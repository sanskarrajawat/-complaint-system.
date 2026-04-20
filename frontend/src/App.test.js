import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders home page hero heading", () => {
  render(<App />);
  expect(screen.getByText(/The smarter way to manage campus issues/i)).toBeInTheDocument();
});

test("renders access denied page copy", () => {
  window.history.pushState({}, "", "/access-denied");
  render(<App />);
  expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
});
