import { render, screen, fireEvent } from "@testing-library/react";
import { useState } from "react";
import userEvent from "@testing-library/user-event";
import { Button, IconButton, LinkButton, BackButton, PageHeader, Card, StatCard, StatusChip, PillTabs, DataTable, Field, TextInput, Select, ReadOnlyField, EmptyState, ErrorState, Drawer, ConfirmDialog, buttonClass } from "../ui";

test("buttons come in primary, secondary, danger and icon forms, with no underline", () => {
  render(<><Button>Save</Button><Button variant="secondary">Cancel</Button><Button variant="danger">Remove</Button><IconButton label="Refresh">↻</IconButton><LinkButton href="/portal/pipeline">Pipeline</LinkButton></>);
  expect(screen.getByRole("button", { name: "Save" }).className).toMatch(/bg-black/);
  expect(screen.getByRole("button", { name: "Cancel" }).className).toMatch(/bg-white/);
  expect(screen.getByRole("button", { name: "Remove" }).className).toMatch(/9d3325/);
  expect(screen.getByRole("button", { name: "Refresh" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Pipeline" })).toHaveAttribute("href", "/portal/pipeline");
  expect(buttonClass()).not.toMatch(/(^|\s)underline(\s|$)/);
  expect(screen.getByRole("link", { name: "Pipeline" }).className).toMatch(/no-underline/);
});
test("back button replaces a breadcrumb", () => {
  render(<BackButton href="/portal/pipeline">Pipeline</BackButton>);
  expect(screen.getByRole("link", { name: /Pipeline/ })).toHaveAttribute("href", "/portal/pipeline");
});
test("page header, card and stat card render their text", () => {
  render(<><PageHeader eyebrow="Money" title="Payments" description="Exact amounts" actions={<Button>Record</Button>} /><Card title="Ledger">x</Card><StatCard label="Collected" value="RM54,000" sub="net" /></>);
  expect(screen.getByRole("heading", { level: 1, name: "Payments" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Ledger" })).toBeInTheDocument();
  expect(screen.getByText("RM54,000")).toBeInTheDocument();
});
test("pill tabs switch value and mark the active tab", () => {
  const onChange = jest.fn();
  render(<PillTabs label="Filter" value="a" onChange={onChange} tabs={[{ key: "a", label: "All", count: 3 }, { key: "b", label: "Due" }]} />);
  expect(screen.getByRole("tab", { name: /All/ })).toHaveAttribute("aria-selected", "true");
  fireEvent.click(screen.getByRole("tab", { name: "Due" }));
  expect(onChange).toHaveBeenCalledWith("b");
});
test("status chips show a word", () => { render(<StatusChip tone="red">Needs fixing</StatusChip>); expect(screen.getByText("Needs fixing")).toBeInTheDocument(); });
test("data table renders headers and rows, or the empty state", () => {
  const { rerender } = render(<DataTable columns={[{ key: "n", header: "Name" }, { key: "c", header: "Class", render: r => r.c.toLowerCase() }]} rows={[{ id: "1", n: "Aina", c: "DA" }]} empty={<EmptyState title="None" />} />);
  expect(screen.getByRole("columnheader", { name: "Name" })).toBeInTheDocument();
  expect(screen.getByText("da")).toBeInTheDocument();
  rerender(<DataTable columns={[{ key: "n", header: "Name" }]} rows={[]} empty={<EmptyState title="Nothing here" body="Add one" />} />);
  expect(screen.getByText("Nothing here")).toBeInTheDocument();
});
test("fields label their control; read-only fields cannot be typed", () => {
  render(<><Field label="Postcode" error="Enter a valid postcode"><TextInput defaultValue="0" invalid /></Field><Field label="Type"><Select><option>One</option></Select></Field><ReadOnlyField label="Staff ID" value="Created when you save" /></>);
  expect(screen.getByLabelText(/Postcode/)).toHaveAttribute("aria-invalid", "true");
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid postcode");
  expect(screen.getByLabelText("Staff ID")).toHaveAttribute("readonly");
});
test("error state offers one retry button", () => {
  const retry = jest.fn(); render(<ErrorState title="Could not load" body="Try again" retryLabel="Try again" onRetry={retry} />);
  fireEvent.click(screen.getByRole("button", { name: "Try again" })); expect(retry).toHaveBeenCalled();
});
function Harness() { const [open, setOpen] = useState(false); return <><button onClick={() => setOpen(true)}>Open</button><Drawer open={open} onClose={() => setOpen(false)} title="Record payment" description="Exact amount" closeLabel="Close" footer={<Button>Save</Button>}><input aria-label="Reference" /></Drawer></>; }
test("drawer is a labelled dialog that closes with Escape and returns focus", () => {
  render(<Harness />);
  const opener = screen.getByRole("button", { name: "Open" }); opener.focus(); fireEvent.click(opener);
  expect(screen.getByRole("dialog", { name: "Record payment" })).toBeInTheDocument();
  expect(screen.getByLabelText("Reference")).toHaveFocus();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(opener).toHaveFocus();
});
test("typing in a drawer field keeps focus there across re-renders", async () => {
  function Typing() { const [v, setV] = useState(""); const [open] = useState(true); return <Drawer open={open} onClose={() => {}} title="T" closeLabel="Close"><input aria-label="First" /><input aria-label="Second" value={v} onChange={e => setV(e.target.value)} /></Drawer>; }
  render(<Typing />);
  await userEvent.type(screen.getByLabelText("Second"), "chat-27nov");
  expect(screen.getByLabelText("Second")).toHaveValue("chat-27nov");
});
test("confirm dialog calls confirm or cancel", () => {
  const ok = jest.fn(), no = jest.fn(); render(<ConfirmDialog open title="Reverse?" body="History stays." confirmLabel="Reverse" cancelLabel="Cancel" closeLabel="Close" onConfirm={ok} onCancel={no} />);
  fireEvent.click(screen.getByRole("button", { name: "Reverse" })); expect(ok).toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" })); expect(no).toHaveBeenCalled();
});
