import { Toaster as Sonner } from "sonner";
import { CircleAlert, CircleCheck, Info, Loader2, TriangleAlert, X } from "lucide-react";
import "./toast.css";

type ToasterProps = React.ComponentProps<typeof Sonner>;

/** App-wide toasts in AutoSphere's own look: light and dark follow the `.dark` class on <html>. */
const Toaster = (props: ToasterProps) => (
  <Sonner
    position="top-right"
    offset={84}
    gap={10}
    visibleToasts={4}
    duration={4500}
    closeButton
    icons={{
      success: <CircleCheck />,
      error: <CircleAlert />,
      warning: <TriangleAlert />,
      info: <Info />,
      loading: <Loader2 className="as-toast__spin" />,
      close: <X />,
    }}
    toastOptions={{
      unstyled: true,
      classNames: {
        toast: "as-toast",
        icon: "as-toast__icon",
        content: "as-toast__content",
        title: "as-toast__title",
        description: "as-toast__description",
        closeButton: "as-toast__close",
        actionButton: "as-toast__action",
        cancelButton: "as-toast__cancel",
        success: "as-toast--success",
        error: "as-toast--error",
        warning: "as-toast--warning",
        info: "as-toast--info",
        loading: "as-toast--loading",
      },
    }}
    {...props}
  />
);

export { Toaster };
