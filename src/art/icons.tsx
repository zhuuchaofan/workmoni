import React from 'react';

export type PixelIconName =
  | 'chat'
  | 'group'
  | 'bank'
  | 'payslip'
  | 'jobs'
  | 'contacts'
  | 'moments'
  | 'calendar'
  | 'evidence'
  | 'profile'
  | 'phone'
  | 'settings'
  | 'save'
  | 'sound'
  | 'mute'
  | 'rain'
  | 'book'
  | 'code'
  | 'coffee'
  | 'heart'
  | 'pulse'
  | 'folder'
  | 'radar'
  | 'coin'
  | 'users'
  | 'lock'
  | 'trophy'
  | 'close'
  | 'skip'
  | 'download'
  | 'warning'
  | 'check'
  | 'briefcase'
  | 'clock';

interface PixelIconProps {
  name: PixelIconName;
  size?: number;
  className?: string;
}

export const PixelIcon: React.FC<PixelIconProps> = ({ name, size = 18, className }) => {
  const renderPaths = () => {
    switch (name) {
      case 'briefcase':
        return (
          <>
            <rect x="5" y="2" width="6" height="2" fill="currentColor" />
            <rect x="2" y="4" width="12" height="10" fill="currentColor" />
            <rect x="3" y="5" width="10" height="4" fill="#141311" opacity="0.25" />
            <rect x="7" y="8" width="2" height="2" fill="#c88a3d" />
          </>
        );
      case 'phone':
        return (
          <>
            <rect x="4" y="1" width="8" height="14" fill="currentColor" />
            <rect x="5" y="3" width="6" height="9" fill="#141311" />
            <rect x="7" y="13" width="2" height="1" fill="#141311" />
          </>
        );
      case 'group':
        return (
          <>
            <rect x="1" y="2" width="11" height="8" fill="currentColor" />
            <rect x="4" y="6" width="11" height="7" fill="currentColor" opacity="0.7" />
            <rect x="3" y="4" width="7" height="1" fill="#141311" />
            <rect x="3" y="6" width="5" height="1" fill="#141311" />
          </>
        );
      case 'chat':
        return (
          <>
            <rect x="2" y="2" width="12" height="9" fill="currentColor" />
            <rect x="4" y="11" width="3" height="3" fill="currentColor" />
            <rect x="4" y="5" width="8" height="1" fill="#141311" />
            <rect x="4" y="8" width="5" height="1" fill="#141311" />
          </>
        );
      case 'bank':
      case 'coin':
        return (
          <>
            <rect x="3" y="2" width="10" height="12" fill="currentColor" />
            <rect x="2" y="4" width="12" height="8" fill="currentColor" />
            <rect x="6" y="4" width="4" height="8" fill="#141311" opacity="0.25" />
            <rect x="5" y="6" width="6" height="1" fill="#141311" />
            <rect x="5" y="9" width="6" height="1" fill="#141311" />
            <rect x="7" y="5" width="2" height="6" fill="#141311" />
          </>
        );
      case 'payslip':
        return (
          <>
            <rect x="3" y="1" width="10" height="14" fill="currentColor" />
            <rect x="5" y="3" width="6" height="2" fill="#141311" />
            <rect x="5" y="7" width="6" height="1" fill="#141311" />
            <rect x="5" y="9" width="4" height="1" fill="#141311" />
            <rect x="5" y="12" width="6" height="1" fill="#b84838" />
          </>
        );
      case 'jobs':
        return (
          <>
            <rect x="5" y="2" width="6" height="2" fill="currentColor" />
            <rect x="2" y="4" width="12" height="10" fill="currentColor" />
            <rect x="7" y="8" width="2" height="2" fill="#141311" />
          </>
        );
      case 'contacts':
      case 'users':
        return (
          <>
            <rect x="5" y="2" width="6" height="5" fill="currentColor" />
            <rect x="2" y="9" width="12" height="5" fill="currentColor" />
            <rect x="6" y="9" width="4" height="2" fill="#141311" opacity="0.3" />
          </>
        );
      case 'moments':
        return (
          <>
            <rect x="2" y="2" width="12" height="12" fill="currentColor" />
            <rect x="4" y="4" width="8" height="8" fill="#141311" />
            <rect x="6" y="6" width="4" height="4" fill="#c88a3d" />
          </>
        );
      case 'calendar':
        return (
          <>
            <rect x="2" y="3" width="12" height="11" fill="currentColor" />
            <rect x="4" y="1" width="2" height="2" fill="currentColor" />
            <rect x="10" y="1" width="2" height="2" fill="currentColor" />
            <rect x="3" y="6" width="10" height="7" fill="#141311" />
            <rect x="5" y="8" width="2" height="2" fill="currentColor" />
            <rect x="9" y="8" width="2" height="2" fill="#b84838" />
          </>
        );
      case 'evidence':
      case 'folder':
        return (
          <>
            <rect x="2" y="3" width="5" height="2" fill="currentColor" />
            <rect x="2" y="5" width="12" height="9" fill="currentColor" />
            <rect x="4" y="8" width="8" height="1" fill="#141311" />
            <rect x="4" y="10" width="5" height="1" fill="#141311" />
          </>
        );
      case 'profile':
        return (
          <>
            <rect x="2" y="2" width="12" height="12" fill="currentColor" />
            <rect x="4" y="4" width="4" height="4" fill="#141311" />
            <rect x="9" y="4" width="3" height="1" fill="#141311" />
            <rect x="9" y="7" width="3" height="1" fill="#141311" />
            <rect x="4" y="10" width="8" height="2" fill="#141311" />
          </>
        );
      case 'settings':
        return (
          <>
            <rect x="6" y="1" width="4" height="14" fill="currentColor" />
            <rect x="1" y="6" width="14" height="4" fill="currentColor" />
            <rect x="3" y="3" width="10" height="10" fill="currentColor" />
            <rect x="6" y="6" width="4" height="4" fill="#141311" />
          </>
        );
      case 'save':
        return (
          <>
            <rect x="2" y="2" width="12" height="12" fill="currentColor" />
            <rect x="4" y="2" width="6" height="5" fill="#141311" />
            <rect x="4" y="9" width="8" height="5" fill="#141311" opacity="0.4" />
          </>
        );
      case 'sound':
        return (
          <>
            <rect x="2" y="6" width="3" height="4" fill="currentColor" />
            <rect x="5" y="4" width="3" height="8" fill="currentColor" />
            <rect x="10" y="5" width="1" height="6" fill="currentColor" />
            <rect x="12" y="3" width="1" height="10" fill="currentColor" />
          </>
        );
      case 'mute':
        return (
          <>
            <rect x="2" y="6" width="3" height="4" fill="currentColor" />
            <rect x="5" y="4" width="3" height="8" fill="currentColor" />
            <rect x="10" y="5" width="2" height="2" fill="#b84838" />
            <rect x="12" y="7" width="2" height="2" fill="#b84838" />
            <rect x="10" y="9" width="2" height="2" fill="#b84838" />
          </>
        );
      case 'rain':
        return (
          <>
            <rect x="3" y="3" width="10" height="4" fill="currentColor" />
            <rect x="2" y="5" width="12" height="3" fill="currentColor" />
            <rect x="4" y="10" width="1" height="3" fill="#7aa8c4" />
            <rect x="8" y="9" width="1" height="4" fill="#7aa8c4" />
            <rect x="12" y="10" width="1" height="3" fill="#7aa8c4" />
          </>
        );
      case 'book':
        return (
          <>
            <rect x="2" y="2" width="5" height="12" fill="currentColor" />
            <rect x="9" y="2" width="5" height="12" fill="currentColor" />
            <rect x="7" y="3" width="2" height="10" fill="#141311" />
          </>
        );
      case 'code':
        return (
          <>
            <rect x="3" y="6" width="2" height="4" fill="currentColor" />
            <rect x="5" y="4" width="1" height="2" fill="currentColor" />
            <rect x="5" y="10" width="1" height="2" fill="currentColor" />
            <rect x="11" y="6" width="2" height="4" fill="currentColor" />
            <rect x="10" y="4" width="1" height="2" fill="currentColor" />
            <rect x="10" y="10" width="1" height="2" fill="currentColor" />
            <rect x="7" y="7" width="2" height="2" fill="#c88a3d" />
          </>
        );
      case 'coffee':
        return (
          <>
            <rect x="3" y="6" width="8" height="7" fill="currentColor" />
            <rect x="11" y="7" width="2" height="4" fill="currentColor" />
            <rect x="5" y="2" width="1" height="3" fill="currentColor" opacity="0.6" />
            <rect x="8" y="2" width="1" height="3" fill="currentColor" opacity="0.6" />
          </>
        );
      case 'heart':
        return (
          <>
            <rect x="3" y="3" width="4" height="4" fill="currentColor" />
            <rect x="9" y="3" width="4" height="4" fill="currentColor" />
            <rect x="2" y="5" width="12" height="4" fill="currentColor" />
            <rect x="4" y="9" width="8" height="2" fill="currentColor" />
            <rect x="6" y="11" width="4" height="2" fill="currentColor" />
          </>
        );
      case 'pulse':
        return (
          <>
            <rect x="1" y="8" width="4" height="2" fill="currentColor" />
            <rect x="5" y="4" width="2" height="8" fill="currentColor" />
            <rect x="7" y="6" width="2" height="6" fill="currentColor" />
            <rect x="9" y="8" width="6" height="2" fill="currentColor" />
          </>
        );
      case 'radar':
        return (
          <>
            <rect x="2" y="2" width="12" height="12" fill="currentColor" opacity="0.3" />
            <rect x="4" y="4" width="8" height="8" fill="#141311" />
            <rect x="7" y="7" width="2" height="2" fill="#c88a3d" />
            <rect x="8" y="3" width="3" height="2" fill="currentColor" />
          </>
        );
      case 'lock':
        return (
          <>
            <rect x="5" y="2" width="6" height="4" fill="currentColor" />
            <rect x="6" y="3" width="4" height="3" fill="#141311" />
            <rect x="3" y="6" width="10" height="8" fill="currentColor" />
            <rect x="7" y="9" width="2" height="3" fill="#141311" />
          </>
        );
      case 'trophy':
        return (
          <>
            <rect x="4" y="2" width="8" height="6" fill="currentColor" />
            <rect x="2" y="3" width="2" height="3" fill="currentColor" />
            <rect x="12" y="3" width="2" height="3" fill="currentColor" />
            <rect x="7" y="8" width="2" height="4" fill="currentColor" />
            <rect x="5" y="12" width="6" height="2" fill="currentColor" />
          </>
        );
      case 'close':
        return (
          <>
            <rect x="3" y="3" width="2" height="2" fill="currentColor" />
            <rect x="5" y="5" width="2" height="2" fill="currentColor" />
            <rect x="7" y="7" width="2" height="2" fill="currentColor" />
            <rect x="9" y="5" width="2" height="2" fill="currentColor" />
            <rect x="11" y="3" width="2" height="2" fill="currentColor" />
            <rect x="5" y="9" width="2" height="2" fill="currentColor" />
            <rect x="3" y="11" width="2" height="2" fill="currentColor" />
            <rect x="9" y="9" width="2" height="2" fill="currentColor" />
            <rect x="11" y="11" width="2" height="2" fill="currentColor" />
          </>
        );
      case 'skip':
        return (
          <>
            <rect x="2" y="3" width="2" height="10" fill="currentColor" />
            <rect x="4" y="5" width="2" height="6" fill="currentColor" />
            <rect x="6" y="7" width="2" height="2" fill="currentColor" />
            <rect x="10" y="3" width="2" height="10" fill="currentColor" />
            <rect x="12" y="3" width="2" height="10" fill="currentColor" />
          </>
        );
      case 'download':
        return (
          <>
            <rect x="7" y="2" width="2" height="7" fill="currentColor" />
            <rect x="4" y="7" width="8" height="2" fill="currentColor" />
            <rect x="6" y="9" width="4" height="2" fill="currentColor" />
            <rect x="2" y="12" width="12" height="2" fill="currentColor" />
          </>
        );
      case 'warning':
        return (
          <>
            <rect x="7" y="2" width="2" height="7" fill="currentColor" />
            <rect x="7" y="11" width="2" height="2" fill="currentColor" />
          </>
        );
      case 'check':
        return (
          <>
            <rect x="2" y="8" width="2" height="2" fill="currentColor" />
            <rect x="4" y="10" width="2" height="2" fill="currentColor" />
            <rect x="6" y="10" width="2" height="2" fill="currentColor" />
            <rect x="8" y="8" width="2" height="2" fill="currentColor" />
            <rect x="10" y="6" width="2" height="2" fill="currentColor" />
            <rect x="12" y="4" width="2" height="2" fill="currentColor" />
          </>
        );
      case 'clock':
        return (
          <>
            <rect x="2" y="2" width="12" height="12" fill="currentColor" />
            <rect x="4" y="4" width="8" height="8" fill="#141311" />
            <rect x="7" y="5" width="2" height="4" fill="currentColor" />
            <rect x="7" y="8" width="4" height="1" fill="#c88a3d" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {renderPaths()}
    </svg>
  );
};
