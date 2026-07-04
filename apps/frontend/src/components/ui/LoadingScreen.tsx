import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export const Skeleton = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('animate-pulse rounded-lg bg-gray-200/80', className)} {...props} />
);

export const LoadingWatch = ({ className }: { className?: string }) => (
  <div
    className={cn(
      'relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-primary-100 bg-white shadow-card',
      className
    )}
    aria-hidden="true"
  >
    <span className="absolute -top-1 h-1.5 w-4 rounded-t-md bg-primary-200" />
    <span className="absolute -bottom-1 h-1.5 w-4 rounded-b-md bg-primary-200" />
    <span className="absolute -right-1 h-3 w-1.5 rounded-r-md bg-primary-300" />
    <span className="absolute inset-1 rounded-full border border-primary-200 bg-gradient-to-br from-white via-primary-50 to-gray-50 shadow-inner" />
    <span className="absolute top-2 h-1.5 w-0.5 rounded-full bg-primary-500" />
    <span className="absolute bottom-2 h-1.5 w-0.5 rounded-full bg-primary-300" />
    <span className="absolute left-2 h-0.5 w-1.5 rounded-full bg-primary-300" />
    <span className="absolute right-2 h-0.5 w-1.5 rounded-full bg-primary-300" />
    <span className="absolute left-1/2 top-1/2 h-4 w-0.5 origin-bottom rounded-full bg-primary-700 animate-clock-sweep" />
    <span className="absolute left-1/2 top-1/2 h-2.5 w-0.5 origin-bottom rounded-full bg-gray-600 animate-clock-sweep-slow" />
    <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-700 ring-2 ring-white" />
  </div>
);

export const RouteLoadingOverlay = () => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/20 backdrop-blur-[2px]">
    <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 py-4 shadow-elevated">
      <LoadingWatch className="h-10 w-10" />
      <div>
        <p className="text-sm font-semibold text-gray-900">Loading</p>
        <p className="text-xs text-gray-500">Preparing your workspace</p>
      </div>
    </div>
  </div>
);

export const FullPageLoadingScreen = () => (
  <div className="flex min-h-screen items-center justify-center bg-gray-100">
    <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 py-4 shadow-card">
      <LoadingWatch />
      <div>
        <p className="text-sm font-semibold text-gray-900">Loading</p>
        <p className="text-xs text-gray-500">Preparing your workspace</p>
      </div>
    </div>
  </div>
);

export const DashboardLoadingSkeleton = () => (
  <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <LoadingWatch />
        <div className="space-y-2">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-3 w-28" />
        </div>
      </div>
      <Skeleton className="h-10 w-32" />
    </div>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="rounded-xl border border-gray-200/80 bg-white p-5 shadow-card">
          <div className="flex items-start justify-between">
            <div className="space-y-3">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-7 w-16" />
            </div>
            <Skeleton className="h-10 w-10 rounded-lg" />
          </div>
          <Skeleton className="mt-5 h-2 w-full" />
        </div>
      ))}
    </div>

    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      <div className="rounded-xl border border-gray-200/80 bg-white p-6 shadow-card xl:col-span-2">
        <div className="mb-6 flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="flex h-64 items-end gap-3">
          {[55, 70, 42, 80, 63, 74, 50, 88, 61, 78, 44, 69].map((height, index) => (
            <Skeleton key={index} className="flex-1 rounded-t-md" style={{ height: `${height}%` }} />
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-gray-200/80 bg-white p-6 shadow-card">
        <div className="mb-6 space-y-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-24" />
        </div>
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

export const DashboardShellLoadingScreen = () => (
  <div className="flex h-screen bg-gray-100">
    <aside className="hidden w-64 shrink-0 flex-col border-r border-gray-800 bg-gray-900 p-4 text-gray-300 md:flex">
      <div className="mb-6 flex h-12 items-center gap-3">
        <Skeleton className="h-9 w-9 rounded-lg bg-gray-700" />
        <div className="space-y-2">
          <Skeleton className="h-3 w-28 bg-gray-700" />
          <Skeleton className="h-2.5 w-20 bg-gray-800" />
        </div>
      </div>
      <div className="space-y-2">
        {Array.from({ length: 7 }).map((_, index) => (
          <Skeleton key={index} className="h-9 w-full bg-gray-800" />
        ))}
      </div>
      <div className="mt-auto flex items-center gap-3 border-t border-gray-800 pt-4">
        <Skeleton className="h-10 w-10 rounded-full bg-gray-700" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-24 bg-gray-700" />
          <Skeleton className="h-2.5 w-16 bg-gray-800" />
        </div>
      </div>
    </aside>

    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-gray-200/80 bg-white/80 px-6 backdrop-blur-md">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-9 w-24" />
      </header>
      <main className="flex-1 overflow-y-auto p-6 lg:p-8">
        <DashboardLoadingSkeleton />
      </main>
    </div>
  </div>
);
