import { Check, X } from "lucide-react";
import { formatDateTime, type ProgressStep } from "../../utils/orderProgress";
import "./OrderTracking.css";

/** The order's stages as a stepper: across on wide screens, down on phones. */
export default function OrderTimeline({ steps }: { steps: ProgressStep[] }) {
  return (
    <ol className="order-timeline" aria-label="Order progress">
      {steps.map((step, index) => (
        <li key={step.key} className={`order-timeline__step is-${step.state}`} aria-current={step.state === "current" ? "step" : undefined}>
          <span className="order-timeline__dot" aria-hidden="true">
            {step.state === "done" ? <Check /> : step.state === "stopped" ? <X /> : index + 1}
          </span>
          <span className="order-timeline__text">
            <strong>{step.label}</strong>
            <small>{step.at ? formatDateTime(step.at) : step.state === "current" ? "In progress" : step.state === "done" ? "Done" : step.detail}</small>
          </span>
        </li>
      ))}
    </ol>
  );
}
