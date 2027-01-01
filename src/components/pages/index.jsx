import { lazy } from "react";

const frames = [
  {
    id: 1,
    name: "About Me",
    relativeUrl: "about-me",
    bookType: "magicbook",
    region: "topLeft",
    description: "about-me",
    component: lazy(() => import("./AboutMe/AboutMe")),
  },
  {
    id: 2,
    name: "Skills",
    relativeUrl: "skills",
    bookType: "oldbook1",
    region: "topLeft",
    description: "skills",
    component: lazy(() => import("./Skills/Skills")),
  },
  {
    id: 3,
    name: "Contacts",
    relativeUrl: "contacts",
    bookType: "oldbook1",
    region: "topLeft",
    description: "contacts",
    component: lazy(() => import("./Contacts/Contact")),
  },
  {
    id: 4,
    name: "Memories",
    relativeUrl: "project-memories",
    bookType: "book",
    region: "topRight",
    description: "project-memories",
    component: lazy(() => import("./Projects/Memories")),
  },
  {
    id: 5,
    name: "Wordle Solver",
    relativeUrl: "project-wordlesolver",
    bookType: "book",
    region: "topRight",
    description: "project-wordlesolver",
    component: lazy(() => import("./Projects/WordleSolver")),
  },
  {
    id: 6,
    name: "Resume",
    relativeUrl: "project-resume",
    bookType: "book",
    region: "topRight",
    description: "project-resume",
    component: lazy(() => import("./Projects/Resume")),
  },
];

export default frames;
