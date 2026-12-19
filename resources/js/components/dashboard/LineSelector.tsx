import { useEffect, useId, useRef, useState } from 'react';
import {
    Factory,
    ChevronsUpDown,
    Search,
    Check,
} from 'lucide-react';

export interface ProductionLine {
    id: number | string;
    name: string;
    code: string;
}

interface LineSelectorProps {
    lines: ProductionLine[];
    selectedLine: ProductionLine | null;
    onSelect: (line: ProductionLine) => void;
    collapsed?: boolean;
}

export default function LineSelector({
    lines,
    selectedLine,
    onSelect,
    collapsed = false,
}: LineSelectorProps) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);

    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const listId = useId();

    const filteredLines = lines.filter((line) =>
        `${line.name} ${line.code}`
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
    );

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
                setSearch('');
                setActiveIndex(0);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    useEffect(() => {
        if (open) {
            inputRef.current?.focus();
        }
    }, [open]);

    useEffect(() => {
        if (open) {
            document
                .getElementById(`${listId}-${activeIndex}`)
                ?.scrollIntoView({ block: 'nearest' });
        }
    }, [activeIndex, open, listId]);

    function closeSelector() {
        setOpen(false);
        setSearch('');
        setActiveIndex(0);
        buttonRef.current?.focus();
    }

    function selectLine(line: ProductionLine) {
        onSelect(line);
        closeSelector();
    }

    function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'Escape') {
            closeSelector();
            return;
        }

        if (!filteredLines.length) return;

        if (event.key === 'ArrowDown') {
            event.preventDefault();

            setActiveIndex((previous) =>
                (previous + 1) % filteredLines.length,
            );
        }

        if (event.key === 'ArrowUp') {
            event.preventDefault();

            setActiveIndex((previous) =>
                (previous - 1 + filteredLines.length) %
                filteredLines.length,
            );
        }

        if (event.key === 'Enter') {
            event.preventDefault();

            const line = filteredLines[activeIndex];

            if (line) {
                selectLine(line);
            }
        }
    }

    return (
        <div
            ref={containerRef}
            className="relative"
        >
            <button
                ref={buttonRef}
                type="button"
                disabled={lines.length === 0}
                aria-expanded={open}
                aria-haspopup="listbox"
                aria-label={selectedLine?.name ?? 'Seleccionar línea'}
                title={collapsed ? selectedLine?.name : undefined}
                onClick={() => {
                    if (open) {
                        closeSelector();
                    } else {
                        setOpen(true);
                    }
                }}
                className={`
                    flex h-11 w-full items-center rounded-lg
                    border border-line bg-hover
                    text-heading transition-colors duration-200
                    hover:bg-hover
                    disabled:cursor-not-allowed disabled:opacity-60
                    ${collapsed ? 'justify-center' : 'gap-3 px-3'}
                `}
            >
                <Factory
                    size={18}
                    strokeWidth={1.7}
                    className="shrink-0"
                />

                {!collapsed && (
                    <>
                        <span className="flex-1 truncate text-left text-sm font-medium">
                            {selectedLine?.name ??
                                (lines.length
                                    ? 'Seleccionar línea'
                                    : 'Sin líneas asignadas')}
                        </span>

                        <ChevronsUpDown
                            size={16}
                            strokeWidth={1.7}
                            className="shrink-0 text-subtle"
                        />
                    </>
                )}
            </button>

            {open && (
                <div
                    className={`
                        absolute z-50 overflow-hidden rounded-xl
                        border border-line bg-panel
                        shadow-lg shadow-black/5
                        ${
                            collapsed
                                ? 'top-0 left-full ml-3 w-64'
                                : 'top-full left-0 mt-2 w-full'
                        }
                    `}
                >
                    <div className="flex items-center gap-2 border-b border-line px-3 py-3">
                        <Search
                            size={16}
                            strokeWidth={1.7}
                            className="shrink-0 text-subtle"
                        />

                        <input
                            ref={inputRef}
                            type="text"
                            role="combobox"
                            aria-label="Buscar línea"
                            aria-expanded={open}
                            aria-controls={listId}
                            aria-activedescendant={
                                filteredLines[activeIndex]
                                    ? `${listId}-${activeIndex}`
                                    : undefined
                            }
                            placeholder="Buscar línea..."
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setActiveIndex(0);
                            }}
                            onKeyDown={handleKeyDown}
                            className="w-full min-w-0 bg-transparent text-sm text-heading outline-none placeholder:text-subtle"
                        />
                    </div>

                    <div
                        id={listId}
                        role="listbox"
                        aria-label="Líneas de producción"
                        className="max-h-64 overflow-y-auto p-1.5"
                    >
                        {filteredLines.map((line, index) => {
                            const selected = selectedLine?.id === line.id;

                            return (
                                <button
                                    key={line.id}
                                    id={`${listId}-${index}`}
                                    type="button"
                                    role="option"
                                    aria-selected={selected}
                                    tabIndex={-1}
                                    onClick={() => selectLine(line)}
                                    onMouseEnter={() => setActiveIndex(index)}
                                    className={`
                                        flex w-full items-center justify-between
                                        gap-2 rounded-lg px-3 py-2.5
                                        text-left transition-colors
                                        ${
                                            activeIndex === index
                                                ? 'bg-hover'
                                                : ''
                                        }
                                        ${
                                            selected
                                                ? 'text-accent'
                                                : 'text-secondary'
                                        }
                                    `}
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium">
                                            {line.name}
                                        </p>

                                        {line.code && (
                                            <p className="mt-0.5 font-mono text-xs text-subtle">
                                                {line.code}
                                            </p>
                                        )}
                                    </div>

                                    {selected && (
                                        <Check
                                            size={16}
                                            strokeWidth={2}
                                            className="shrink-0 text-accent"
                                        />
                                    )}
                                </button>
                            );
                        })}

                        {filteredLines.length === 0 && (
                            <p className="px-3 py-6 text-center text-sm text-subtle">
                                No se encontraron líneas
                            </p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}