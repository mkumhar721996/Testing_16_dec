import { QRCodeSVG } from 'qrcode.react';

export function QrCode({ value }: { value: string }) {
  return (
    <div className="qr" role="img" aria-label="QR code for your authenticator app">
      <QRCodeSVG value={value} size={144} />
    </div>
  );
}
