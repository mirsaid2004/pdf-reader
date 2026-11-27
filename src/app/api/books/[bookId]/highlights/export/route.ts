import { handleHighlightsExport } from "@/modules/annotations/server";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/books/[bookId]/highlights/export">,
) {
  const { bookId } = await params;
  return handleHighlightsExport(bookId);
}
