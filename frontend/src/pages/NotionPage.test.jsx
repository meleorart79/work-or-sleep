import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import NotionPage from "./NotionPage";
import { api } from "../lib/api";

jest.mock("../lib/api", () => ({
  api: {
    notion: jest.fn(),
    completeSection: jest.fn(),
    submitQuiz: jest.fn(),
    addError: jest.fn(),
    analyzeProof: jest.fn(),
  },
}));

jest.mock("react-router-dom", () => ({
    useParams: () => ({ id: "test-notion" }),
    useNavigate: () => jest.fn(),
    useSearchParams: () => [new URLSearchParams()],
}), { virtual: true });

jest.mock("framer-motion", () => {
  const React = require("react");

  const motionComponent = (tag) =>
    React.forwardRef(
      (
        {
          initial,
          animate,
          exit,
          whileInView,
          viewport,
          transition,
          onViewportEnter,
          ...props
        },
        ref
      ) => React.createElement(tag, { ...props, ref })
    );

  return {
    motion: {
      section: motionComponent("section"),
      div: motionComponent("div"),
    },
    AnimatePresence: ({ children }) =>
      React.createElement(React.Fragment, null, children),
  };
});

const notionFixture = {
  meta: {
    title: "Test notion",
    week_title: "Semaine de test",
    domain: "Mathématiques",
    duration: 30,
  },
  content: {
    intro: "Introduction de test",
    definition: "Définition de test",
    proof: {
      statement: "Démontrer que cette propriété est vraie.",
      hint: "Commencez par examiner les hypothèses.",
    },
    quiz: [
      {
        question: "Quelle est la bonne réponse ?",
        options: ["Réponse correcte", "Réponse incorrecte"],
        correct: 0,
        explanation: "Voici pourquoi la première réponse est correcte.",
      },
    ],
  },
  mastery: 0,
  generated: false,
  needs_generation: false,
};

beforeEach(() => {
  jest.clearAllMocks();

  api.notion.mockResolvedValue(notionFixture);
  api.completeSection.mockResolvedValue({});
});

test("proof and quiz state survive active section updates", async () => {
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: jest.fn(),
  });

  render(<NotionPage />);

  // Wait until both interactive components have loaded.
  const proofInput = await screen.findByTestId("proof-input");
  const quizOption = await screen.findByTestId("quiz-option-1");

  // Enter a proof and select an incorrect quiz answer.
  const proofText = "Supposons que x soit strictement positif.";
  fireEvent.change(proofInput, {
    target: { value: proofText },
  });

  fireEvent.click(quizOption);

  // Confirm both pieces of state have been established.
  expect(proofInput.value).toBe(proofText);
  expect(quizOption.className).toContain("border-[#EF4444]");
  expect(
    screen.getByText(
      "Voici pourquoi la première réponse est correcte."
    )
  ).not.toBeNull();

  // Change the active section through the table of contents.
  fireEvent.click(screen.getByTestId("toc-definition"));

  // Both components must retain their internal state.
  await waitFor(() => {
    expect(screen.getByTestId("proof-input").value).toBe(proofText);
    expect(
      screen.getByTestId("quiz-option-1").className
    ).toContain("border-[#EF4444]");
  });

  expect(
    screen.getByText(
      "Voici pourquoi la première réponse est correcte."
    )
  ).not.toBeNull();

  expect(api.completeSection).toHaveBeenCalledWith({
    notion_id: "test-notion",
    section: "definition",
  });
});
