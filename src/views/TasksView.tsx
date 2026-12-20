import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { PriorityBadge } from '../components/StatusBadge';
import type { ModalKey } from '../components/Layout';
import { TASK_PRIORITIES, TASK_STATUSES } from '../data/seed';
import { useLegalStore } from '../store/useLegalStore';
import type { TaskPriority, TaskStatus } from '../types/legal';

export function TasksView({ onOpenModal }: { onOpenModal: (key: ModalKey) => void }) {
  const { db, t, advanceTask, moveTask, deleteTask, openCaseByRef, showToast } = useLegalStore();

  const [prioFilter, setPrioFilter] = useState<'Toutes' | TaskPriority>('Toutes');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  const grouped = useMemo(() => {
    const filtered = db.tasks.filter(
      (tsk) => prioFilter === 'Toutes' || tsk.priority === prioFilter
    );
    return {
      'À faire': filtered.filter((tsk) => tsk.status === 'À faire'),
      'En cours': filtered.filter((tsk) => tsk.status === 'En cours'),
      Terminées: filtered.filter((tsk) => tsk.status === 'Terminées'),
    } as Record<TaskStatus, typeof filtered>;
  }, [db.tasks, prioFilter]);

  const badgeStyles: Record<TaskStatus, string> = {
    'À faire': 'bg-surface-muted text-on-surface',
    'En cours': 'bg-primary-container text-primary',
    Terminées: 'bg-success-container text-on-success-container',
  };

  const handleDrop = (e: React.DragEvent, targetCol: TaskStatus) => {
    e.preventDefault();
    const id = draggedId ?? e.dataTransfer.getData('text/plain');
    if (id) {
      moveTask(id, targetCol);
      showToast(`Tâche déplacée vers "${targetCol}".`);
    }
    setDraggedId(null);
    setDragOverCol(null);
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[24px] font-semibold tracking-[-0.4px] leading-8 text-on-background">
            {t('tasks_title')}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant mt-1">
            {t('tasks_sub')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={prioFilter}
            onChange={(e) => setPrioFilter(e.target.value as 'Toutes' | TaskPriority)}
            className="rounded border border-outline-subtle bg-surface px-3 py-1.5 text-[13px] focus:border-primary focus:outline-none"
          >
            <option value="Toutes">Toutes les priorités</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onOpenModal('new-task')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-[13px] font-medium whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('add')}</span>
          </button>
        </div>
      </div>

      {/* 3-Column Task Board */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {TASK_STATUSES.map((col) => {
          const items = grouped[col];
          const isOver = dragOverCol === col;
          return (
            <section
              key={col}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(col);
              }}
              onDragLeave={() => setDragOverCol((prev) => (prev === col ? null : prev))}
              onDrop={(e) => handleDrop(e, col)}
              className={`bg-surface border rounded-md p-4 flex flex-col gap-3 transition-colors ${
                isOver ? 'border-primary bg-primary-container/15' : 'border-outline-subtle'
              }`}
            >
              <div className="flex items-center justify-between pb-2 border-b border-outline-subtle">
                <h2 className="font-title text-[15px] font-semibold text-on-surface">{col}</h2>
                <span
                  className={`px-2 py-0.5 rounded-full font-mono text-[12px] font-medium tabular-nums ${badgeStyles[col]}`}
                >
                  {items.length}
                </span>
              </div>

              <div className="flex flex-col gap-2.5 min-h-[120px]">
                {items.length > 0 ? (
                  items.map((tsk) => (
                    <article
                      key={tsk.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedId(tsk.id);
                        e.dataTransfer.setData('text/plain', tsk.id);
                      }}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverCol(null);
                      }}
                      className={`p-3.5 rounded border bg-surface-subtle flex flex-col gap-2 cursor-grab active:cursor-grabbing ${
                        tsk.priority === 'Urgent' ? 'border-error/40' : 'border-outline-subtle'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openCaseByRef(tsk.caseRef)}
                          className="font-mono text-[12px] font-medium text-primary hover:underline cursor-pointer"
                        >
                          {tsk.caseRef}
                        </button>
                        <PriorityBadge priority={tsk.priority} />
                      </div>
                      <p className="font-body text-[14px] font-medium text-on-surface">
                        {tsk.title}
                      </p>
                      <div className="flex items-center justify-between text-[12px] font-label text-on-surface-variant pt-1">
                        <span>{tsk.assignee}</span>
                        <span className="font-mono tabular-nums">{tsk.dueDate}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        {tsk.status !== 'Terminées' ? (
                          <button
                            type="button"
                            onClick={() => {
                              const next =
                                tsk.status === 'À faire' ? 'En cours' : 'Terminées';
                              advanceTask(tsk.id);
                              showToast(`Tâche déplacée vers "${next}".`);
                            }}
                            className="text-start font-label text-[12px] font-medium text-primary hover:underline cursor-pointer"
                          >
                            Passer à l’étape suivante →
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              moveTask(tsk.id, 'À faire');
                              showToast('Tâche rouverte.');
                            }}
                            className="text-start font-label text-[12px] font-medium text-on-surface-variant hover:text-primary hover:underline cursor-pointer"
                          >
                            Rouvrir
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            deleteTask(tsk.id);
                            showToast('Tâche supprimée.');
                          }}
                          className="p-1 rounded text-on-surface-variant hover:text-error cursor-pointer"
                          aria-label="Supprimer la tâche"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </article>
                  ))
                ) : (
                  <p className="font-body text-[13px] text-on-surface-variant py-6 text-center">
                    Aucune tâche
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
