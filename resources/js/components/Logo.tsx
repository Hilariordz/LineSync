import type { SVGProps } from 'react';

export function Logo({ className = 'size-10 text-primary', ...props }: SVGProps<SVGSVGElement>) {
    const labelled = Boolean(props['aria-label'] || props['aria-labelledby']);

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 1080 700"
            fill="currentColor"
            className={className}
            role={labelled ? 'img' : undefined}
            aria-hidden={labelled ? undefined : true}
            focusable="false"
            {...props}
        >
            <path d="M 50 452 L 128 336 H 170 C 244 336 264 315 312 249 L 397 133 C 454 55 523 12 611 12 H 1070 L 968 164 H 682 C 598 164 557 193 514 252 L 440 353 C 390 422 326 452 239 452 Z M 1030 248 L 952 364 H 910 C 836 364 816 385 768 451 L 683 567 C 626 645 557 688 469 688 H 10 L 112 536 H 398 C 482 536 523 507 566 448 L 640 347 C 690 278 754 248 841 248 Z" />
        </svg>
    );
}

export default Logo;
