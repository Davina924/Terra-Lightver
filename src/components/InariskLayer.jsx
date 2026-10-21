import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { imageMapLayer } from 'esri-leaflet';

// Layer peta bahaya resmi dari inaRISK BNPB (diambil langsung dari server BNPB, tidak perlu download)
const INARISK_URL = {
  banjir: 'https://gis.bnpb.go.id/server/rest/services/inarisk/layer_bahaya_banjir/ImageServer',
  longsor: 'https://gis.bnpb.go.id/server/rest/services/inarisk/layer_bahaya_tanah_longsor/ImageServer',
};

export default function InariskLayer({ jenis, opacity = 0.7 }) {
  const map = useMap();

  useEffect(() => {
    const url = INARISK_URL[jenis];
    if (!url) return undefined;

    const layer = imageMapLayer({
      url,
      opacity,
      attribution: 'Peta bahaya: <a href="https://inarisk.bnpb.go.id" target="_blank" rel="noreferrer">inaRISK BNPB</a>',
    }).addTo(map);

    return () => {
      map.removeLayer(layer);
    };
  }, [map, jenis, opacity]);

  return null;
}
