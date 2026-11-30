'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface Props {
  text: string;
  size?: number;
  className?: string;
}

export default function QRCodeDisplay({ text, size = 100, className = '' }: Props) {
  const [svgString, setSvgString] = useState<string>('');

  useEffect(() => {
    if (!text) return;

    QRCode.toString(
      text,
      {
        type: 'svg',
        width: size,
        margin: 1,
        color: {
          dark: '#0f172a', // Slate 900
          light: '#ffffff',
        },
      },
      (err, svg) => {
        if (!err && svg) {
          setSvgString(svg);
        }
      }
    );
  }, [text, size]);

  if (!svgString) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`bg-slate-100 rounded flex items-center justify-center text-[10px] text-slate-400 ${className}`}
      >
        QR...
      </div>
    );
  }

  return (
    <div
      className={`inline-block ${className}`}
      dangerouslySetInnerHTML={{ __html: svgString }}
    />
  );
}
