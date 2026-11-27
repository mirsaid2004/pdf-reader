import { coverRedirectResponse } from "@/modules/books/server";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/books/[bookId]/cover">,
) {
  const { bookId } = await params;
  return coverRedirectResponse(bookId);
}
