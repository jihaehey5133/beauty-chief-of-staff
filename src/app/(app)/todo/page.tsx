import { Suspense } from "react";
import PageHeader from "@/components/PageHeader";
import PanelSkeleton from "@/components/PanelSkeleton";
import TodoPanel from "@/components/TodoPanel";

export default function TodoPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader eyebrow="Your list" title="To-do" />
      <div className="max-w-md">
        <Suspense fallback={<PanelSkeleton />}>
          <TodoPanel />
        </Suspense>
      </div>
    </div>
  );
}
