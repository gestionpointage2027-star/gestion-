import { playSound } from '../utils/sounds';

interface AvatarCircleProps {
  name: string;
  photo?: string;
  sizeClass?: string;
  textClass?: string;
  onClick?: () => void;
  ring?: boolean;
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function AvatarCircle({
  name,
  photo,
  sizeClass = 'h-12 w-12',
  textClass = 'text-sm',
  onClick,
  ring = true,
}: AvatarCircleProps) {
  const clickable = !!onClick && !!photo;

  const content = photo ? (
    <img
      src={photo}
      alt={name}
      referrerPolicy="no-referrer"
      className="h-full w-full object-cover"
    />
  ) : (
    <span className={`font-bold tracking-wide text-[#F4F7FA] ${textClass}`}>
      {getInitials(name)}
    </span>
  );

  const cls = `${sizeClass} shrink-0 overflow-hidden rounded-full flex items-center justify-center ${
    photo ? 'bg-[#23272D]' : 'glass-circle'
  } ${ring ? 'ring-1 ring-white/30' : ''}`;

  if (clickable) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          playSound('tick');
          onClick?.();
        }}
        aria-label={`Voir la photo de ${name}`}
        className={`${cls} cursor-pointer`}
      >
        {content}
      </button>
    );
  }

  return <div className={cls}>{content}</div>;
}
