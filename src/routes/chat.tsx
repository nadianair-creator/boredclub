import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowRight, Check, Copy, LogOut, PlayCircle, Send, Sparkles } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import { AvatarArt } from '@/components/avatar-art';
import { getMessages, sendMessage } from '@/lib/chat.functions';
import { isRoomCode, newRoomCode, normalizeRoomCode, MAX_MESSAGE, MAX_NAME, ROOM_LENGTH } from '@/lib/chat';
import { parseYouTubeId } from '@/lib/videos';

export const Route = createFileRoute('/chat')({
  validateSearch: (search: Record<string, unknown>): { room?: string } => (typeof search['room'] === 'string' ? { room: search['room'] } : {}),
  head: () => ({ meta: [{ title: 'Chat with friends — Bored Club' }, { name: 'description', content: 'Start a private chat room at Bored Club and share the code with your friends.' }, { property: 'og:title', content: 'Chat with friends — Bored Club' }, { property: 'og:description', content: 'Start a room, share the code, and chat with your friends.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: ChatPage,
});

const NAME_KEY = 'boredclub-chat-name';
function ChatPage() {
  const { room: rawRoom } = Route.useSearch();
  const navigate = Route.useNavigate();
  const room = rawRoom && isRoomCode(rawRoom) ? rawRoom : null;
  const [name, setName] = useState('');
  const [ready, setReady] = useState(false);
  useEffect(() => { setName(window.localStorage.getItem(NAME_KEY) ?? ''); setReady(true); }, []);
  const saveName = (value: string) => { setName(value); window.localStorage.setItem(NAME_KEY, value); };
  return (
    <div className="site-shell" data-testid={ready ? 'chat-ready' : 'chat-loading'}>
      <SiteHeader active="chat" />
      <main className="page-main">
        {room
          ? <Room room={room} name={name.trim()} onName={saveName} />
          : <Lobby name={name} onName={saveName} badRoom={Boolean(rawRoom)} onEnter={code => { void navigate({ to: '/chat', search: { room: code } }); }} />}
      </main>
      <SiteFooter />
    </div>
  );
}

function Lobby({ name, onName, onEnter, badRoom }: { name: string; onName: (value: string) => void; onEnter: (room: string) => void; badRoom: boolean }) {
  const [code, setCode] = useState('');
  const named = name.trim() !== '';
  return (
    <>
      <div className="eyebrow page-eyebrow">THE HANGOUT</div>
      <h2 className="page-title">Chat with your friends <span>✳</span></h2>
      <p className="page-lead">Start a room, send the code to your friends, and you’re all chatting. No sign-ups.</p>
      {badRoom && <p role="alert" className="form-error">That room code doesn’t look right. Check it and try again.</p>}
      <div className="lobby">
        <label className="lobby-name">Your name<input className="text-field" value={name} maxLength={MAX_NAME} placeholder="What should friends call you?" onChange={e => onName(e.target.value)} autoComplete="nickname" /></label>
        <div className="lobby-cards">
          <section className="lobby-card lavender"><h3>Start a new room</h3><p>You’ll get a secret code to share.</p><button className="dark-button" disabled={!named} onClick={() => onEnter(newRoomCode(crypto.getRandomValues(new Uint8Array(ROOM_LENGTH))))}><Sparkles size={16} /> Create room</button></section>
          <form className="lobby-card mint" onSubmit={e => { e.preventDefault(); onEnter(code); }}><h3>Join a friend’s room</h3><p>Type the code they sent you.</p><input className="text-field code-field" aria-label="Room code" value={code} maxLength={ROOM_LENGTH} placeholder="ABCD2345" onChange={e => setCode(normalizeRoomCode(e.target.value))} autoComplete="off" /><button className="dark-button" disabled={!named || !isRoomCode(code)}>Join room <ArrowRight size={16} /></button></form>
        </div>
        {!named && <p className="panel-hint">Add your name first so friends know who’s talking.</p>}
        <p className="safety-note">Only share room codes with people you know. Anyone with the code can read and join the chat.</p>
      </div>
    </>
  );
}

function Room({ room, name, onName }: { room: string; name: string; onName: (value: string) => void }) {
  const fetchMessages = useServerFn(getMessages);
  const postMessage = useServerFn(sendMessage);
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const [draftName, setDraftName] = useState('');
  const [copied, setCopied] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const queryKey = ['chat', room];
  const { data: messages, isError } = useQuery({ queryKey, queryFn: () => fetchMessages({ data: { room } }), refetchInterval: 2500 });
  const send = useMutation({
    mutationFn: (body: string) => postMessage({ data: { room, name, body } }),
    onSuccess: () => { setText(''); return queryClient.invalidateQueries({ queryKey }); },
  });
  const lastId = messages?.[messages.length - 1]?.id;
  useEffect(() => { const list = listRef.current; if (list) list.scrollTop = list.scrollHeight; }, [lastId]);
  const copy = async () => { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return (
    <section className="chat-room" aria-label="Chat room">
      <div className="chat-top">
        <div><div className="eyebrow page-eyebrow">ROOM CODE</div><h2 className="room-code">{room}</h2></div>
        <div className="chat-actions"><button className="soft-button" onClick={() => { void copy(); }}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? 'Link copied!' : 'Copy invite link'}</button><Link to="/chat" className="soft-button"><LogOut size={15} /> Leave</Link></div>
      </div>
      <div className="chat-list" ref={listRef} role="log" aria-label="Messages">
        {messages === undefined && !isError && <p className="chat-empty">Opening the room…</p>}
        {isError && messages === undefined && <p className="chat-empty" role="alert">Couldn’t load the chat. Trying again…</p>}
        {messages?.length === 0 && <p className="chat-empty">It’s quiet in here. Say hi, then share the code with a friend!</p>}
        {messages?.map(message => {
          const videoId = message.body.split(/\s+/).map(parseYouTubeIdFromWord).find(Boolean);
          return (
            <div key={message.id} className={`chat-message ${message.sender_name === name ? 'mine' : ''}`}>
              <AvatarArt id={message.avatar} photo={message.avatarPhotoUrl} size={36} className="chat-avatar" />
              <div className="chat-message-content">
                <span className="chat-meta">{message.sender_name} · {new Date(message.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
                <p>{message.body}</p>
                {videoId && <Link to="/videos" search={{ v: videoId }} className="chat-video"><PlayCircle size={15} /> Watch this video</Link>}
              </div>
            </div>
          );
        })}
      </div>
      {name === ''
        ? <form className="inline-form" onSubmit={e => { e.preventDefault(); if (draftName.trim()) onName(draftName.trim()); }}><input className="text-field" aria-label="Your name" placeholder="Your name, to join the chat" maxLength={MAX_NAME} value={draftName} onChange={e => setDraftName(e.target.value)} /><button className="dark-button" disabled={draftName.trim() === ''}>Join chat</button></form>
        : <form className="inline-form" onSubmit={e => { e.preventDefault(); const body = text.trim(); if (body && !send.isPending) send.mutate(body); }}><input className="text-field" aria-label="Message" placeholder={`Message as ${name}…`} maxLength={MAX_MESSAGE} value={text} onChange={e => setText(e.target.value)} autoComplete="off" /><button className="dark-button" disabled={text.trim() === '' || send.isPending}><Send size={16} /> Send</button></form>}
      {send.isError && <p role="alert" className="form-error">That message didn’t send. Please try again.</p>}
      <p className="safety-note">Only share this code with people you know. Anyone with it can read and join the chat.</p>
    </section>
  );
}
// Only words that look like links count, so an ordinary 11-letter word is never mistaken for a video.
function parseYouTubeIdFromWord(word: string) { return /youtu\.?be/i.test(word) ? parseYouTubeId(word) : null; }
