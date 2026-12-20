import { useMemo, useState } from 'react';
import { FileText, Search, Trash2 } from 'lucide-react';
import { ModalShell } from '../components/Modals';
import { DOCUMENT_CATEGORIES } from '../data/seed';
import { useLegalStore } from '../store/useLegalStore';
import type { DocumentCategory, DocumentFormat, DocumentItem } from '../types/legal';

export function DocumentsView() {
  const { db, t, openCaseByRef, deleteDocument, showToast } = useLegalStore();

  const [catFilter, setCatFilter] = useState<'Toutes' | DocumentCategory>('Toutes');
  const [formatFilter, setFormatFilter] = useState<'Tous' | DocumentFormat>('Tous');
  const [query, setQuery] = useState('');
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.documents.filter((d) => {
      const matchCat = catFilter === 'Toutes' || d.category === catFilter;
      const matchFmt = formatFilter === 'Tous' || d.format === formatFilter;
      const matchQ =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.caseRef.toLowerCase().includes(q) ||
        d.clientName.toLowerCase().includes(q);
      return matchCat && matchFmt && matchQ;
    });
  }, [db.documents, catFilter, formatFilter, query]);

  const handleDownload = (doc: DocumentItem) => {
    const content = [
      `Legal Office — Fiche documentaire`,
      `Fichier : ${doc.name}`,
      `Catégorie : ${doc.category}`,
      `Dossier : ${doc.caseRef}`,
      `Client : ${doc.clientName}`,
      `Ajouté le : ${doc.addedDate} par ${doc.addedBy}`,
      `Observation : ${doc.note ?? '—'}`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.name.replace(/\.[^.]+$/, '')}_fiche.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Téléchargement de ${doc.name} lancé.`);
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[24px] font-semibold tracking-[-0.4px] leading-8 text-on-background">
            {t('docs_title')}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant mt-1">
            {t('docs_sub')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <span className="absolute inset-y-0 start-3 flex items-center text-on-surface-variant pointer-events-none">
              <Search className="w-3.5 h-3.5" />
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrer les pièces..."
              className="rounded border border-outline-subtle bg-surface ps-8 pe-3 py-1.5 text-[13px] focus:border-primary focus:outline-none w-44 sm:w-56"
            />
          </div>
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value as 'Tous' | DocumentFormat)}
            className="rounded border border-outline-subtle bg-surface px-3 py-1.5 text-[13px] focus:border-primary focus:outline-none"
          >
            <option value="Tous">Tous les formats</option>
            <option value="PDF">PDF</option>
            <option value="DOCX">DOCX</option>
            <option value="JPG">JPG</option>
          </select>
        </div>
      </div>

      {/* Folder Categories */}
      <div className="flex flex-wrap items-center gap-2">
        {(['Toutes', ...DOCUMENT_CATEGORIES] as const).map((cat) => {
          const active = catFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`px-3 py-1.5 rounded font-label text-[13px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-primary-container text-primary'
                  : 'border border-outline-subtle bg-surface text-on-surface-variant hover:bg-surface-subtle'
              }`}
            >
              {cat === 'Toutes' ? 'Tous les dossiers' : cat}
            </button>
          );
        })}
      </div>

      {/* Documents Table */}
      <section className="bg-surface border border-outline-subtle rounded-md overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead className="bg-surface-subtle border-b border-outline-subtle">
              <tr>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Nom du fichier
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Client associé
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Dossier associé
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Date d’ajout
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Type
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Ajouté par
                </th>
                <th scope="col" className="px-5 py-3 text-end font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-subtle">
              {filteredDocs.length > 0 ? (
                filteredDocs.map((d) => (
                  <tr key={d.id} className="hover:bg-surface-subtle transition-colors">
                    <td className="px-5 py-3.5 font-body text-[14px] font-medium text-on-surface">
                      {d.name}
                    </td>
                    <td className="px-5 py-3.5 font-body text-[13px] text-on-surface">
                      {d.clientName}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[12px] font-medium tabular-nums">
                      <button
                        type="button"
                        onClick={() => openCaseByRef(d.caseRef)}
                        className="text-primary hover:underline cursor-pointer"
                      >
                        {d.caseRef}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[12px] text-on-surface-variant tabular-nums">
                      {d.addedDate}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="px-2 py-0.5 rounded-sm bg-surface-muted text-on-surface font-mono text-[12px] font-medium">
                        {d.format}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                      {d.addedBy}
                    </td>
                    <td className="px-5 py-3.5 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(d)}
                          className="px-2.5 py-1 rounded border border-outline-subtle font-label text-[12px] font-medium hover:border-primary hover:text-primary cursor-pointer"
                        >
                          Aperçu
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownload(d)}
                          className="px-2.5 py-1 rounded border border-outline-subtle font-label text-[12px] font-medium hover:bg-surface-subtle cursor-pointer"
                        >
                          Télécharger
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-8 text-center font-body text-[13px] text-on-surface-variant"
                  >
                    Aucun document dans cette catégorie.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Preview Modal */}
      {previewDoc && (
        <ModalShell
          title={previewDoc.name}
          onClose={() => setPreviewDoc(null)}
          maxWidth="max-w-lg"
        >
          <div className="p-5 flex flex-col gap-4">
            <div className="p-6 rounded bg-surface-subtle border border-outline-subtle text-center flex flex-col items-center gap-2">
              <FileText className="w-8 h-8 text-primary" />
              <p className="font-body text-[13px] text-on-surface-variant">
                {previewDoc.category} · {previewDoc.caseRef} · Ajouté le {previewDoc.addedDate} par{' '}
                {previewDoc.addedBy}
              </p>
              {previewDoc.sizeLabel && (
                <p className="font-mono text-[12px] text-on-surface-variant">
                  Format {previewDoc.format} · {previewDoc.sizeLabel}
                </p>
              )}
              <p className="font-body text-[13px] text-on-surface mt-1">
                {previewDoc.note ?? 'Accès restreint aux membres du cabinet autorisés.'}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  deleteDocument(previewDoc.id);
                  setPreviewDoc(null);
                  showToast('Document retiré de la bibliothèque.');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-subtle text-[12px] font-medium text-error hover:bg-error-container/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Supprimer</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload(previewDoc)}
                  className="px-4 py-2 rounded border border-outline-subtle font-label text-[13px] font-medium hover:bg-surface-subtle cursor-pointer"
                >
                  Télécharger
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="px-4 py-2 rounded bg-primary text-on-primary font-label text-[13px] font-medium cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </ModalShell>
      )}
    </>
  );
}
