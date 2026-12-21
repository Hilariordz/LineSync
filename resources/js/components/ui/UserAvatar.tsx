import { useState } from 'react';

export default function UserAvatar({
    name,
    photo,
    className = 'size-6 bg-primary/10 text-[10px] text-accent',
}: {
    name: string;
    photo: string | null;
    className?: string;
}) {
    const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
    const initials = name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0))
        .join('')
        .toLocaleUpperCase('es-MX');

    return (
        <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full font-semibold ${className}`}>
            {photo && photo !== failedPhoto ? (
                <img
                    src={photo}
                    alt=""
                    loading="lazy"
                    className="size-full rounded-full object-cover"
                    onError={() => setFailedPhoto(photo)}
                />
            ) : (
                initials
            )}
        </span>
    );
}
