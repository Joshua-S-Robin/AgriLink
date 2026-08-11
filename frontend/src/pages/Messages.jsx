import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "@/api";
import { useAuth } from "@/AuthContext";
import { Shell } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ImagePlus, Send, X, MessageSquare } from "lucide-react";

export default function Messages() {
  const { user } = useAuth();
  const { state: navState } = useLocation();
  const [convs, setConvs] = useState([]);
  const [active, setActive] = useState(navState?.peer || null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [image, setImage] = useState(null);
  const fileRef = useRef(null);
  const endRef = useRef(null);

  const loadConvs = () => api.get("/conversations").then((r) => setConvs(r.data));

  const loadMessages = (peerId) =>
    api.get(`/conversations/${peerId}/messages`).then((r) => setMessages(r.data));

  useEffect(() => { loadConvs(); }, []);

  useEffect(() => {
    if (!active?.user_id) return;
    loadMessages(active.user_id);
    const id = setInterval(() => loadMessages(active.user_id), 6000);
    return () => clearInterval(id);
  }, [active?.user_id]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [messages]);

  const pickImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_500_000) return toast.error("Please pick an image under 2.5 MB");
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result);
    reader.readAsDataURL(file);
  };

  const send = async () => {
    if (!text.trim() && !image) return;
    try {
      await api.post("/messages", { to_user_id: active.user_id, text, image });
      setText(""); setImage(null);
      if (fileRef.current) fileRef.current.value = "";
      loadMessages(active.user_id);
      loadConvs();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not send message");
    }
  };

  return (
    <Shell>
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-primary">Messages</h1>
      <p className="mt-2 text-muted-foreground">Chat with buyers and farmers, share photos of your produce.</p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-8">
        <div className="lg:col-span-4 bg-card border border-border rounded-xl p-4" data-testid="conversation-list">
          {convs.length === 0 && !active && (
            <p className="text-sm text-muted-foreground p-2">No conversations yet. Start one from a produce listing.</p>
          )}
          {active && !convs.some((c) => c.other_user_id === active.user_id) && (
            <button className="w-full text-left p-3 rounded-lg bg-accent/10 border border-primary" data-testid="conv-new">
              <p className="font-semibold text-sm">{active.name}</p>
              <p className="text-xs text-muted-foreground">New conversation</p>
            </button>
          )}
          {convs.map((c) => (
            <button key={c.conversation_id} data-testid={`conv-${c.other_user_id}`}
              onClick={() => setActive({ user_id: c.other_user_id, name: c.other_name })}
              className={`w-full text-left p-3 rounded-lg transition-colors ${
                active?.user_id === c.other_user_id ? "bg-accent/10 border border-primary" : "hover:bg-muted border border-transparent"}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-sm">{c.other_name}</p>
                <span className="text-[10px] uppercase text-muted-foreground">{c.other_role}</span>
              </div>
              <p className="text-xs text-muted-foreground truncate">{c.last_message}</p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8 bg-card border border-border rounded-xl flex flex-col" data-testid="chat-panel">
          {!active ? (
            <div className="p-10 text-center text-muted-foreground flex-1 flex flex-col items-center justify-center">
              <MessageSquare className="w-6 h-6 mb-3" />
              <p className="text-sm">Pick a conversation to start chatting.</p>
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b border-border">
                <p className="font-semibold" data-testid="chat-peer-name">{active.name}</p>
              </div>
              <div className="p-5 space-y-3 max-h-[420px] overflow-y-auto" data-testid="message-list">
                {messages.length === 0 && <p className="text-sm text-muted-foreground">No messages yet — say hello.</p>}
                {messages.map((m) => {
                  const mine = m.from_user_id === user.user_id;
                  return (
                    <div key={m.message_id} className={`flex ${mine ? "justify-end" : "justify-start"}`}
                      data-testid={`message-${m.message_id}`}>
                      <div className={`max-w-[80%] rounded-xl px-4 py-2.5 ${mine ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                        {m.image && <img src={m.image} alt="attachment" className="rounded-lg mb-2 max-h-56 object-cover" data-testid="message-image" />}
                        {m.text && <p className="text-sm whitespace-pre-wrap">{m.text}</p>}
                        <p className={`text-[10px] mt-1 ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                          {new Date(m.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>
              <div className="p-4 border-t border-border">
                {image && (
                  <div className="relative inline-block mb-3" data-testid="image-preview">
                    <img src={image} alt="preview" className="h-24 rounded-lg border border-border" />
                    <button onClick={() => { setImage(null); if (fileRef.current) fileRef.current.value = ""; }}
                      data-testid="remove-image-btn"
                      className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
                <div className="flex gap-2">
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickImage} data-testid="image-input" />
                  <Button variant="outline" size="icon" className="rounded-lg shrink-0"
                    onClick={() => fileRef.current?.click()} data-testid="attach-image-btn">
                    <ImagePlus className="w-4 h-4" />
                  </Button>
                  <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message…"
                    data-testid="message-input" onKeyDown={(e) => e.key === "Enter" && send()} />
                  <Button onClick={send} className="rounded-lg shrink-0" data-testid="send-message-btn">
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </Shell>
  );
}
