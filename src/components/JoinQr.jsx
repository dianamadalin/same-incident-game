import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function JoinQr({ value, size = 360 }) {
  const [src, setSrc] = useState('');

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#13283F', light: '#FFFFFF' },
    }).then((url) => {
      if (!cancelled) setSrc(url);
    });
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  return (
    <div className="rounded-3xl bg-white p-4 shadow-sheet" style={{ width: size + 32 }}>
      {src ? (
        <img src={src} width={size} height={size} alt={`QR code that opens ${value}`} />
      ) : (
        <div className="bg-paper" style={{ width: size, height: size }} />
      )}
    </div>
  );
}
