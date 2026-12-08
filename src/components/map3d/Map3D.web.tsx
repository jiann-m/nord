import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { MAPBOX_TOKEN } from '@/lib/mapbox';
import { readMessage, startPoint, stateMessage } from './bridge';
import { MapMissing } from './MapMissing';
import { buildMapPage } from './mapPage';
import type { Map3DProps } from './types';

// BROWSER (Chrome): the same 3D map page as on the phone, inside an iframe.
// Messages go through window.postMessage instead of the WebView bridge.
export function Map3D(props: Map3DProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [html] = useState(() => buildMapPage({ token: MAPBOX_TOKEN, mode: props.mode, center: startPoint(props) }));
  const message = stateMessage(props);
  // Keep the newest onPick without listening again on every render
  const onPick = useRef(props.onPick);
  onPick.current = props.onPick;

  // Listen to the map page
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (!frame.current || event.source !== frame.current.contentWindow) return;
      const data = readMessage(event.data);
      if (!data) return;
      if (data.type === 'ready') setReady(true);
      else if (data.type === 'pick' && onPick.current) onPick.current({ latitude: data.latitude, longitude: data.longitude });
      else if (data.type === 'error') console.warn('Map:', data.message);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Send the newest state whenever it changes
  useEffect(() => {
    if (ready && frame.current?.contentWindow) frame.current.contentWindow.postMessage(message, '*');
  }, [ready, message]);

  if (!MAPBOX_TOKEN) return <MapMissing height={props.height} />;

  return (
    <View
      className="overflow-hidden rounded-2xl border border-line bg-card"
      style={props.height ? { height: props.height } : { flex: 1 }}
      accessibilityLabel={props.label ?? '3D map'}
    >
      <iframe
        ref={frame}
        srcDoc={html}
        title={props.label ?? '3D map'}
        style={{ border: 0, width: '100%', height: '100%' }}
        allow="geolocation"
      />
    </View>
  );
}