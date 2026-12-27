import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { GoogleSignInButton } from '@/components/google-sign-in';
import { joinPlaylist, makePlaylistInvite, removePlaylistEditor } from '@/lib/playlists.functions';
import { playlistLink, type PlaylistRole } from '@/lib/playlists';

type Access = { role: PlaylistRole; invite: string | null; editors: { id: string; name: string }[] };
type Props = { code: string; hasOwner: boolean; signedIn: boolean; checking: boolean; access: Access | undefined; invite: string | undefined; returnPath: string; onNotice: (text: string) => void; onJoined: () => void };

/** Says who may edit the open playlist, and lets its owner invite or remove friends. */
export function PlaylistSharing({ code, hasOwner, signedIn, checking, access, invite, returnPath, onNotice, onJoined }: Props) {
  const queryClient = useQueryClient();
  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: ['playlist-access'] }), queryClient.invalidateQueries({ queryKey: ['my-playlists'] })]);
  const copyInvite = (value: string) => { const link = playlistLink(window.location.origin, code, value); void navigator.clipboard.writeText(link).then(() => onNotice('Invite link copied. Send it only to friends you trust to edit.'), () => onNotice(`Copy this invite link: ${link}`)); };
  const make = useServerFn(makePlaylistInvite);
  const join = useServerFn(joinPlaylist);
  const removeEditor = useServerFn(removePlaylistEditor);
  const makeMutation = useMutation({ mutationFn: make, onSuccess: data => { void refresh(); copyInvite(data.invite); } });
  const joinMutation = useMutation({ mutationFn: join, onSuccess: () => { void refresh(); onNotice('You can now edit this playlist.'); onJoined(); } });
  const removeMutation = useMutation({ mutationFn: removeEditor, onSuccess: () => { void refresh(); onNotice('That friend can no longer edit this playlist. The old invite link is switched off, so make a new one to invite others.'); } });
  const problem = makeMutation.error ?? joinMutation.error ?? removeMutation.error;
  const body = () => {
    if (!hasOwner) return <p className="panel-hint">This older playlist has no owner, so it is watch-only. Make a new playlist to save videos.</p>;
    if (checking) return <p className="panel-hint" role="status">Checking who can edit…</p>;
    if (!signedIn) return <><p className="panel-hint">{invite ? 'You’ve been invited to edit this playlist. Sign in to join.' : 'Watch-only. Sign in if you own this playlist or were invited to edit it.'}</p><GoogleSignInButton returnPath={returnPath} /></>;
    if (!access) return <p className="panel-hint" role="status">Checking who can edit…</p>;
    if (access.role === 'editor') return <p className="panel-hint">You can edit this playlist as an invited friend.</p>;
    if (access.role === 'viewer') return invite
      ? <><p className="panel-hint">You’ve been invited to edit this playlist.</p><button className="dark-button" disabled={joinMutation.isPending} onClick={() => joinMutation.mutate({ data: { code, invite } })}>{joinMutation.isPending ? 'Joining…' : 'Join as editor'}</button></>
      : <p className="panel-hint">Watch-only. Ask the owner for an invite if you’d like to edit.</p>;
    const currentInvite = access.invite;
    return <>
      <p className="panel-hint">You own this playlist. Only you and friends you invite can add or remove videos.</p>
      <div className="playlist-invite-actions">
        {currentInvite && <button className="soft-button" onClick={() => copyInvite(currentInvite)}>Copy invite link</button>}
        <button className="soft-button" disabled={makeMutation.isPending} onClick={() => makeMutation.mutate({ data: { code } })}>{currentInvite ? 'Make a new invite link' : 'Invite friends to edit'}</button>
      </div>
      {currentInvite && <p className="panel-hint">Making a new invite link stops the old one from working.</p>}
      {access.editors.length > 0 && <ul className="playlist-editors" aria-label="Invited friends">{access.editors.map(editor => <li key={editor.id}><span>{editor.name}</span><button className="soft-button" aria-label={`Remove ${editor.name} as editor`} disabled={removeMutation.isPending} onClick={() => removeMutation.mutate({ data: { code, editor: editor.id } })}>Remove</button></li>)}</ul>}
    </>;
  };
  return <div className="playlist-sharing">{body()}{problem && <p role="alert" className="form-error">{problem.message}</p>}</div>;
}
