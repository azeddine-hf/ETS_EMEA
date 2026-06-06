import { render, screen } from "@testing-library/react";

import Pagination from "@/components/Pagination";

describe("Pagination", () => {
  it("renders pagination controls", () => {
    render(<Pagination currentPage={2} totalPages={4} onPageChange={jest.fn()} />);

    expect(screen.getByRole("navigation", { name: /pagination/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /page 2/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /next/i })).toBeInTheDocument();
  });
});
