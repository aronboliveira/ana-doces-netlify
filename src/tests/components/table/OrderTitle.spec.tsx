import { render, screen } from "@testing-library/react";
import OrderTitle from "src/tableComponents/OrderTitle";
import { OrderTitleProps } from "src/declarations/interfaces";

describe("OrderTitle Component", () => {
  const defaultProps: OrderTitleProps = {
    id: "1",
    title: "Test Product",
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders without crashing", () => {
    render(<table><tbody><OrderTitle {...defaultProps} /></tbody></table>);
    expect(screen.getByText("Test Product")).toBeInTheDocument();
  });

  test("sets correct IDs and classes", () => {
    render(<table><tbody><OrderTitle {...defaultProps} /></tbody></table>);
    const td = screen.getByText("Test Product").closest("td");
    expect(td).toHaveAttribute("id", "titleCel_1");
    expect(td).toHaveClass("celName");

    const output = screen.getByText("Test Product");
    expect(output).toHaveAttribute("id", "titleOutp_1");
    expect(output).toHaveClass("outp_orderTitle");
  });

  test("handles missing id prop", () => {
    render(<OrderTitle {...({ id: undefined, title: "No ID" } as any)} />);
    const td = screen.getByText("No ID").closest("td");
    expect(td).toHaveAttribute("id", "titleCel_unfilled");
  });

  test("handles missing title prop", () => {
    render(<OrderTitle {...({ id: "2", title: undefined } as any)} />);
    const output = document.getElementById("titleOutp_2");
    expect(output).toHaveTextContent("");
  });
});
