import { Editor } from "@/components/editor";
export default async function Page({
  params,
}: {
  params: Promise<{ prodID: string }>;
}) {
  return <Editor prodID={(await params).prodID} />;
}
