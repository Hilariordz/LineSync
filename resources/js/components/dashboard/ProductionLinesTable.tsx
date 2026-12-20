import { Factory, Search } from 'lucide-react';
import { useState } from 'react';

interface ProductionLine {
    id: number;
    name: string;
    code: string;
    is_active: boolean;
    supervisors: number;
    leaders: number;
}

interface Props {
    lines: ProductionLine[];
}

export default function ProductionLinesTable({ lines }: Props) {
    const [search, setSearch] = useState('');

    const query = search.trim().toLowerCase();

    const filteredLines = lines.filter(
        (line) =>
            line.name.toLowerCase().includes(query) ||
            line.code.toLowerCase().includes(query),
    );

    return (
        <section className="min-w-0 overflow-hidden rounded-2xl border border-line bg-panel shadow-xs">
            <div className="flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <h2 className="text-lg font-semibold tracking-tight text-heading">
                        Líneas de producción
                    </h2>

                    <p className="mt-1 text-sm text-secondary">
                        Estado y personal asignado.
                    </p>
                </div>

                <div className="relative">
                    <Search
                        size={16}
                        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-secondary"
                    />

                    <input
                        type="search"
                        aria-label="Buscar líneas de producción"
                        placeholder="Buscar línea..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className="h-10 w-full rounded-lg border border-line bg-canvas pr-3 pl-9 text-sm text-heading outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 lg:w-52"
                    />
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead>
                        <tr className="border-y border-line bg-canvas">
                            <th className="px-6 py-3 font-medium whitespace-nowrap text-secondary">
                                Línea
                            </th>

                            <th className="px-4 py-3 font-medium text-secondary">
                                Código
                            </th>

                            <th className="px-4 py-3 text-center font-medium text-secondary">
                                Supervisores
                            </th>

                            <th className="px-4 py-3 text-center font-medium text-secondary">
                                Líderes
                            </th>

                            <th className="px-6 py-3 font-medium text-secondary">
                                Estado
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {filteredLines.map((line) => (
                            <tr
                                key={line.id}
                                className="border-b border-line transition-colors last:border-b-0 hover:bg-hover"
                            >
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3 whitespace-nowrap">
                                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-accent">
                                            <Factory
                                                size={17}
                                                strokeWidth={1.7}
                                            />
                                        </div>

                                        <span className="font-medium text-heading">
                                            {line.name}
                                        </span>
                                    </div>
                                </td>

                                <td className="px-4 py-4 font-mono text-xs whitespace-nowrap text-secondary">
                                    {line.code}
                                </td>

                                <td className="px-4 py-4 text-center text-heading">
                                    {line.supervisors}
                                </td>

                                <td className="px-4 py-4 text-center text-heading">
                                    {line.leaders}
                                </td>

                                <td className="px-6 py-4">
                                    <span
                                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
                                            line.is_active
                                                ? 'bg-emerald-500/10 text-emerald-600'
                                                : 'bg-red-500/10 text-red-500'
                                        }`}
                                    >
                                        <span className="size-1.5 rounded-full bg-current" />

                                        {line.is_active
                                            ? 'Activa'
                                            : 'Inactiva'}
                                    </span>
                                </td>
                            </tr>
                        ))}

                        {filteredLines.length === 0 && (
                            <tr>
                                <td
                                    colSpan={5}
                                    className="px-6 py-16 text-center text-secondary"
                                >
                                    <Factory
                                        size={32}
                                        strokeWidth={1.5}
                                        className="mx-auto mb-3"
                                    />

                                    {search.trim()
                                        ? 'No se encontraron líneas.'
                                        : 'Todavía no hay líneas registradas.'}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="border-t border-line px-6 py-4 text-xs text-secondary">
                Mostrando {filteredLines.length} de {lines.length} líneas
            </div>
        </section>
    );
}