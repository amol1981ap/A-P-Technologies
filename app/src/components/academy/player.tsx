/**
 * Academy player on the phone: expo-video for uploaded files, a small YouTube page in a WebView
 * for YouTube links (it posts time / playing / length back once a second).
 */
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useEffectEvent, useRef, type ComponentRef } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

import type { PlayerHandle, PlayerProps } from './player-types';

const frame = { width: '100%', aspectRatio: 16 / 9, borderRadius: 18, overflow: 'hidden', backgroundColor: '#111' } as const;

export function AcademyPlayer(props: PlayerProps) {
  return props.url ? <FilePlayer {...props} url={props.url} /> : <YouTubePlayer {...props} />;
}

function FilePlayer({ url, startAt, onReady }: PlayerProps & { url: string }) {
  const player = useVideoPlayer(url, (p) => {
    if (startAt > 0) p.currentTime = startAt;
  });
  const ready = useEffectEvent((h: PlayerHandle) => onReady(h));
  useEffect(() => {
    ready({
      time: () => player.currentTime,
      playing: () => player.playing,
      duration: () => (player.duration > 0 ? player.duration : null),
      seek: (t) => {
        player.currentTime = Math.max(0, t);
        player.play();
      },
    });
  }, [player]);
  return (
    <View style={frame}>
      <VideoView player={player} style={{ width: '100%', height: '100%' }} nativeControls allowsPictureInPicture={false} />
    </View>
  );
}

function youtubePage(id: string, start: number) {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;background:#111}#p{width:100%;height:100%}</style></head>
<body><div id="p"></div><script src="https://www.youtube.com/iframe_api"></script><script>
var player;
function onYouTubeIframeAPIReady(){
  player = new YT.Player('p',{videoId:'${id}',width:'100%',height:'100%',
    playerVars:{start:${Math.floor(start)},rel:0,modestbranding:1,playsinline:1}});
  setInterval(function(){
    if(!player||!player.getCurrentTime) return;
    window.ReactNativeWebView.postMessage(JSON.stringify({t:player.getCurrentTime(),p:player.getPlayerState()===1,d:player.getDuration()}));
  },1000);
}
</script></body></html>`;
}

function YouTubePlayer({ youtubeId, startAt, onReady }: PlayerProps) {
  const state = useRef({ t: startAt, p: false, d: 0 });
  const web = useRef<ComponentRef<typeof WebView> | null>(null);
  const ready = useEffectEvent((h: PlayerHandle) => onReady(h));
  useEffect(() => {
    ready({
      time: () => state.current.t,
      playing: () => state.current.p,
      duration: () => (state.current.d > 0 ? state.current.d : null),
      seek: (t) => {
        const at = Math.max(0, Math.floor(t));
        web.current?.injectJavaScript(`player&&player.seekTo&&(player.seekTo(${at},true),player.playVideo());true;`);
      },
    });
  }, []);
  if (!youtubeId) return <View style={frame} />;
  return (
    <View style={frame}>
      <WebView
        ref={web}
        source={{ html: youtubePage(youtubeId, startAt), baseUrl: 'https://www.youtube.com' }}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        onMessage={(e) => {
          try {
            state.current = JSON.parse(e.nativeEvent.data);
          } catch {
            // ignore malformed messages
          }
        }}
        style={{ backgroundColor: '#111' }}
      />
    </View>
  );
}
