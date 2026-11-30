import { handleReadingReport } from "@/modules/reader/server";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/books/[bookId]/reading">,
) {
  const { bookId } = await params;
  return handleReadingReport(request, bookId);
}
