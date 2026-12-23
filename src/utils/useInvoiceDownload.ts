import { useState } from "react";
import { toast } from "sonner";
import { apiErrorMessage } from "../redux/api/baseApi";
import { useDownloadInvoiceMutation } from "../redux/fetchers/orders/orderApi";

/** Saves a file the browser already has in memory (an object URL), then frees it. */
function saveFile(url: string, fileName: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Downloads an order's PDF invoice (the request carries the sign-in token, so a plain link can't). */
export function useInvoiceDownload({ admin = false }: { admin?: boolean } = {}) {
  const [downloadInvoice] = useDownloadInvoiceMutation();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const download = async (order: { id: string; number: string }) => {
    setDownloadingId(order.id);
    try {
      const url = await downloadInvoice({ id: order.id, admin }).unwrap();
      saveFile(url, `AutoSphere-Invoice-${order.number}.pdf`);
      toast.success(`Invoice for order ${order.number} downloaded.`);
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't download the invoice. Please try again."));
    } finally {
      setDownloadingId(null);
    }
  };

  return { download, downloadingId };
}
