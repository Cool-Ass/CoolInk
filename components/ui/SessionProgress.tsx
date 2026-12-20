type Estimate = { estimatedSessionsMin: number | null; estimatedSessionsMax: number | null; status: string };

export default function SessionProgress({ project, completed }: { project: Estimate; completed: number }) {
  const { estimatedSessionsMin: min, estimatedSessionsMax: max } = project;
  const total = max || min;
  const estimate = min && max && min !== max ? min + "–" + max : total;
  return (
    <span className="flow-progress">
      {total && total > 0 && (
        <progress aria-label="Postęp sesji względem planu" value={Math.min(completed, total)} max={total} />
      )}
      <span>
        Ukończone sesje: {completed}
        {estimate ? " / " + estimate : ""}
      </span>
    </span>
  );
}
