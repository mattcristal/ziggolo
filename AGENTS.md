You are working on Ziggolo, an interactive electronics learning platform.

Repository:
https://github.com/mattcristal/ziggolo

Live website:
https://ziggolo.vercel.app/

PROJECT VISION

Transform Ziggolo into a beginner-friendly, interactive learning platform where users can discover electronics, sensors, microcontrollers and embedded programming through experimentation.

The experience should combine the educational approach of Brilliant and PhET, the approachable electronics experience of Tinkercad, and the technical capabilities of Wokwi.

The primary audience includes beginners with no previous electronics or programming experience. Experienced developers should still have access to the full simulator.

CORE PRINCIPLES

1. Learn by doing.
2. Explain concepts using simple English.
3. Introduce technical terminology gradually.
4. Explain why something happens after every important interaction.
5. Give users one clear primary action at a time.
6. Encourage experimentation and curiosity.
7. Make mistakes part of the learning experience.
8. Preserve access to advanced functionality.
9. Make the experience welcoming, modern and enjoyable.
10. Connect hardware, code and real-world applications.

DESIGN DIRECTION

- Preserve Ziggolo's orange and dark navy identity.
- Preserve the existing interactive hardware illustrations.
- Use clean typography, generous spacing and clear visual hierarchy.
- Use friendly illustrations and meaningful animations where helpful.
- Avoid excessive badges, borders, technical labels and visual clutter.
- Use existing Lucide icons instead of decorative emoji.
- Support light and dark modes.
- Make the interface responsive and accessible.
- Use progressive disclosure for advanced information.
- Keep the professional engineering character of the application.

EDUCATIONAL WRITING GUIDELINES

- Use short sentences and familiar words.
- Assume the learner has no previous electronics knowledge.
- Explain a concept before introducing its technical name.
- Use real-world examples and analogies where appropriate.
- Explain technical terms when they first appear.
- Prefer active voice.
- Avoid unnecessary acronyms.
- Avoid overly childish or patronizing language.
- Preserve scientific and technical accuracy.
- Every lesson must answer:
  What am I doing?
  Why am I doing it?
  What did I learn?

TECHNICAL REQUIREMENTS

- Inspect the repository and existing architecture before making changes.
- Follow existing project conventions and applicable AGENTS.md instructions.
- Continue using Svelte 5, TypeScript, Tailwind CSS, shadcn-svelte and the existing component system.
- Reuse the existing simulation engine.
- Preserve the MicroZig editor, simulated sensors, real hardware support, Web Serial integration, monitoring and dashboard.
- Keep educational content separate from simulation logic.
- Prefer reusable, data-driven components.
- Avoid unnecessary dependencies.
- Avoid unrelated refactoring.
- Preserve existing user settings and stored progress where possible.
- Maintain accessibility and keyboard navigation.

DEVELOPMENT WORKFLOW

For each task:
1. Inspect the relevant existing implementation.
2. Identify dependencies and potential regressions.
3. Implement the requested functionality.
4. Run the project's available checks, tests and production build.
5. Add or update relevant automated tests.
6. Verify the affected user flows in a browser when available.
7. Check desktop, tablet and mobile layouts where relevant.
8. Summarize changes, files modified, verification results and remaining issues.

Do not deploy, push or remove existing functionality unless explicitly requested.

Implement only the scope of each subsequent prompt, while keeping this project vision in mind.

For now, inspect the repository, summarize its architecture and identify the relevant components for the upcoming work. Do not modify the code yet.
