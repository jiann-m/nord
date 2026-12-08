import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { MAPBOX_TOKEN } from '@/lib/mapbox';
import { readMessage, startPoint, stateMessage } from './bridge';
import { MapMissing } from './MapMissing';
import { buildMapPage } from './mapPage';
import type { Map3DProps } from './types';

// PHONE: the 3D map page inside a WebView. Map3D.web.tsx does the same in the browser with an iframe.
export function Map3D(props: Map3DProps) {
  const webView = useRef<ComponentRef<typeof WebView>>(null);
  const [ready, setReady] = useState(false);
  // The page is made once: changing it would reload the whole map
  const [html] = useState(() => buildMapPage({ token: MAPBOX_TOKEN, mode: props.mode, center: startPoint(props) }));
  const message = stateMessage(props);

  // Send the newest state whenever it changes (and once the page is ready)
  useEffect(() => {
    if (!ready || !webView.current) return;
    webView.current.injectJavaScript(`window.nordReceive && window.nordReceive(${message}); true;`);
  }, [ready, message]);

  function onMessage(event: WebViewMessageEvent) {
    const data = readMessage(event.nativeEvent.data);
    if (!data) return;
    if (data.type === 'ready') setReady(true);
    else if (data.type === 'pick' && props.onPick) props.onPick({ latitude: data.latitude, longitude: data.longitude });
    else if (data.type === 'error') console.warn('Map:', data.message);
  }

  if (!MAPBOX_TOKEN) return <MapMissing height={props.height} />;

  return (
    <View
      className="overflow-hidden rounded-2xl border border-line bg-card"
      style={props.height ? { height: props.height } : { flex: 1 }}
      accessibilityLabel={props.label ?? '3D map'}
    >
      <WebView
        ref={webView}
        source={{ html, baseUrl: 'https://nord.app' }}
        originWhitelist={['*']}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        nestedScrollEnabled
        bounces={false}
        overScrollMode="never"
        style={{ flex: 1, backgroundColor: 'transparent' }}
      />
    </View>
  );
}