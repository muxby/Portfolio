import { RouterContextProvider } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { getRouter } from "@/router";
import { exhibits } from "./exhibits";
import { ExperimentIndex } from "./ExperimentIndex";

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const search = (value: string) =>
  fireEvent.change(screen.getByRole("searchbox"), { target: { value } });

function renderIndex() {
  const view = render(
    <RouterContextProvider router={getRouter()}>
      <ExperimentIndex />
    </RouterContextProvider>,
  );
  // jsdom has the dialog element but no modal methods.
  const dialog = view.container.querySelector("dialog")!;
  dialog.showModal = () => {
    dialog.open = true;
  };
  dialog.close = () => {
    dialog.open = false;
    dialog.dispatchEvent(new Event("close"));
  };
  click("Browse index");
  return view;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("links to every original experiment and searches its details", () => {
  renderIndex();
  const links = screen.getAllByRole("link");
  expect(links.map((a) => a.getAttribute("href"))).toEqual(
    exhibits.map((item) => ("href" in item ? item.href : item.to)),
  );
  for (const term of ["  FiELd DRive ", "keychains", "cinematic", "01"]) {
    search(term);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/experiments/route");
  }
  search("absent");
  expect(screen.getByText("No matching experiments.")).toBeVisible();
  click("Show all experiments");
  expect(screen.getByRole("searchbox")).toHaveFocus();
  expect(screen.getAllByRole("link")).toHaveLength(exhibits.length);
});

it("persists saves across visits and resets search and filters on close", () => {
  const first = renderIndex();
  click("Save Campus Atlas");
  first.unmount();
  renderIndex();
  expect(button("Save Campus Atlas")).toHaveAttribute("aria-pressed", "true");
  click(/Saved 1/);
  expect(screen.getByRole("link")).toHaveAttribute("href", "/experiments/campus");
  search("campus");
  click("Close index");
  click("Browse index");
  expect(screen.getByRole("searchbox")).toHaveValue("");
  expect(screen.getAllByRole("link")).toHaveLength(exhibits.length);
  click(/Saved 1/);
  click("Save Campus Atlas");
  expect(screen.getByText("No saved experiments yet.")).toBeVisible();
  expect(button(/Saved 0/)).toHaveFocus();
});

it("ignores invalid saved data and keeps saves in memory if writes are blocked", () => {
  localStorage.setItem("portfolio.saved-experiments.v1", "{");
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException();
  });
  renderIndex();
  expect(button(/Saved 0/)).toBeVisible();
  click("Save Dragon Valley");
  expect(screen.getByText(/Browser storage is unavailable/)).toBeVisible();
  click("Close index");
  click("Browse index");
  click(/Saved 1/);
  expect(screen.getByRole("link")).toHaveAttribute(
    "href",
    "https://dragonvalley.mubeenkhalid.com/",
  );
});

it("copies an absolute link and offers manual selection if permission is denied", async () => {
  const writeText = vi
    .fn()
    .mockResolvedValueOnce(undefined)
    .mockRejectedValueOnce(new DOMException());
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  renderIndex();
  click("Copy link to Field Drive");
  expect(await screen.findByText("Copied")).toBeInTheDocument();
  expect(writeText).toHaveBeenCalledWith(new URL("/experiments/route", location.href).href);
  click("Copy link to Dragon Valley");
  const url = await screen.findByLabelText("Link to Dragon Valley");
  expect(url).toHaveAttribute("readonly");
  expect(url).toHaveValue("https://dragonvalley.mubeenkhalid.com/");
});
