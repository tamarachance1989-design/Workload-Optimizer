import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ObjectUploader } from "@workspace/object-storage-web";
import {
  useCreateDocument,
  useListDocuments,
  getListDocumentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { UploadCloud, FileText, Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";
import type { UploadResult } from "@uppy/core";

function statusBadge(status: string) {
  switch (status) {
    case "completed":
      return (
        <Badge className="gap-1 bg-primary/10 text-primary hover:bg-primary/10">
          <CheckCircle2 className="h-3 w-3" /> Completed
        </Badge>
      );
    case "failed":
      return (
        <Badge variant="destructive" className="gap-1">
          <XCircle className="h-3 w-3" /> Failed
        </Badge>
      );
    default:
      return (
        <Badge variant="secondary" className="gap-1">
          <Clock className="h-3 w-3" /> Processing
        </Badge>
      );
  }
}

export default function Scan() {
  const queryClient = useQueryClient();
  const listDocumentsQuery = useListDocuments({
    query: { refetchInterval: 4000, queryKey: getListDocumentsQueryKey() },
  });
  const { data: documents, isLoading } = listDocumentsQuery;
  const createDocument = useCreateDocument();
  const [lastUploadedName, setLastUploadedName] = useState<string | null>(null);

  const handleComplete = async (
    result: UploadResult<Record<string, unknown>, Record<string, unknown>>,
  ) => {
    const successful = result.successful?.[0];
    if (!successful) return;

    const uploadURL = (successful.uploadURL ?? "") as string;
    const objectPath = (successful.response?.body as { objectPath?: string })?.objectPath;

    const resolvedPath =
      objectPath ??
      (() => {
        try {
          return new URL(uploadURL).pathname;
        } catch {
          return uploadURL;
        }
      })();

    setLastUploadedName(successful.name ?? "receipt");

    await createDocument.mutateAsync({
      data: {
        fileName: successful.name ?? "receipt",
        objectPath: resolvedPath.startsWith("/objects/")
          ? resolvedPath
          : `/objects/${resolvedPath.replace(/^\/+/, "")}`,
        contentType: successful.type ?? "application/octet-stream",
      },
    });

    queryClient.invalidateQueries({ queryKey: getListDocumentsQueryKey() });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Scan a Receipt</h1>
          <p className="text-muted-foreground mt-1">
            Upload a photo or PDF of a receipt or invoice. We'll automatically extract the
            vendor, amount, date, and category.
          </p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed border-border py-12">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                <UploadCloud className="h-7 w-7 text-primary" />
              </div>
              <div className="text-center">
                <p className="font-medium">Drag & drop, or click to upload</p>
                <p className="text-sm text-muted-foreground mt-1">
                  JPG, PNG, or PDF — up to 10MB
                </p>
              </div>
              <ObjectUploader
                maxNumberOfFiles={1}
                maxFileSize={10485760}
                onGetUploadParameters={async (file) => {
                  const res = await fetch("/api/storage/uploads/request-url", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      name: file.name,
                      size: file.size,
                      contentType: file.type || "application/octet-stream",
                    }),
                  });
                  const data = await res.json();
                  return {
                    method: "PUT" as const,
                    url: data.uploadURL,
                    headers: { "Content-Type": file.type || "application/octet-stream" },
                  };
                }}
                onComplete={handleComplete}
                buttonClassName="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <UploadCloud className="h-4 w-4" />
                Upload Receipt
              </ObjectUploader>
              {lastUploadedName && (
                <p className="text-xs text-muted-foreground">
                  Uploaded "{lastUploadedName}" — extraction in progress below.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Uploads</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="py-8 text-center text-muted-foreground">Loading...</div>
            ) : !documents || documents.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground text-sm">
                No documents uploaded yet.
              </div>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-md bg-muted flex items-center justify-center shrink-0">
                        {doc.status === "processing" ? (
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                        ) : (
                          <FileText className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{doc.fileName}</p>
                        <p className="text-sm text-muted-foreground truncate">
                          {doc.status === "completed"
                            ? [
                                doc.extractedVendor,
                                doc.extractedAmount != null
                                  ? `$${doc.extractedAmount.toFixed(2)}`
                                  : null,
                                doc.extractedDate,
                                doc.extractedCategory,
                              ]
                                .filter(Boolean)
                                .join(" · ")
                            : doc.status === "failed"
                              ? doc.errorMessage ?? "Extraction failed"
                              : "Extracting data..."}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0">{statusBadge(doc.status)}</div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
