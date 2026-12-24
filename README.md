# InterviewMentor AI

Practice coding interviews with an AI interviewer that coaches instead of handing you the answer.

**Live demo: https://interview-mentor-ai-five.vercel.app**

- 22 problems with constraints and starter code in Python, Java and C++
- Live tips: a tooltip on the line when you finish a line with a mistake (can be turned off)
- Line-by-line review: bugs, improvements and complexity, highlighted in the editor
- Progressive hints
- Drafts and solved problems saved in your browser

Code is reviewed by a language model and is not executed, so treat verdicts as feedback, not proof.

## Run it

```sh
npm install
cp .env.example .env   # add a Gemini API key
npm run dev
npm test
```

## How it works

React and CodeMirror on the front end, built with Vite. One serverless function (`api/review.js`) calls Gemini with a JSON response schema, so the key stays on the server. It caps request size and rate.

## Background

Started as a team capstone project at Virginia Tech (2024) by Ayush Aggarwal, Anjali Bhargava, parikshitpawde and jinzzasol. Original repository: [jinzzasol/capstone_project](https://github.com/jinzzasol/capstone_project). Version 2 is a rewrite of the app.
