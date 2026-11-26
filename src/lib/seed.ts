import { Assignment } from "./types";
import { createId } from "./utils";

function daysFromNow(days: number, hour = 23, minute = 59): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function createSeedAssignments(): Assignment[] {
  const now = new Date().toISOString();
  return [
    {
      id: createId(),
      title: "Everyday Activity: Campus Route Planner",
      courseCode: "CS 212",
      dueDate: daysFromNow(3, 17, 0),
      status: "In Progress",
      instructions:
        "Design and implement a small Python program that helps a student plan a walking route between three campus locations. Your program should accept start, midpoint, and destination inputs, estimate total walking time using provided distances, and print a clear itinerary. Include input validation, meaningful variable names, and comments explaining your logic.",
      notes:
        "Professor Nguyen said we can assume valid campus location names from the provided list. Remember to test the edge case where start and destination are the same.",
      referenceLinks: [
        { id: createId(), label: "Assignment Brief (Canvas)", url: "https://canvas.university.edu/courses/cs212/assignments/everyday-activity" },
        { id: createId(), label: "Python Style Guide", url: "https://peps.python.org/pep-0008/" },
        { id: createId(), label: "Campus Distance Map PDF", url: "https://campus.university.edu/maps/walking-distances.pdf" },
      ],
      checklist: [
        { id: createId(), text: "Read the assignment brief and rubric", completed: true },
        { id: createId(), text: "Create route_planner.py with required inputs", completed: true },
        { id: createId(), text: "Add input validation for empty/same locations", completed: false },
        { id: createId(), text: "Calculate and display total walking time", completed: false },
        { id: createId(), text: "Add comments and clean up variable names", completed: false },
        { id: createId(), text: "Run sample tests from the handout", completed: false },
      ],
      submissionRules: {
        requiredFileFormat: ".py",
        filenamePattern: "LastName_CS212_EverydayActivity.py",
        filenameExample: "Garcia_CS212_EverydayActivity.py",
        submissionPortal: "Canvas > CS 212 > Assignments > Everyday Activity",
        submissionSteps: [
          "Confirm your file runs without errors in Python 3.",
          "Rename the file to match the required filename pattern.",
          "Upload the .py file to the Canvas assignment page.",
          "Submit and verify the submission receipt appears.",
        ],
      },
      preflightChecks: [
        { id: createId(), text: "All required sections/features are included", checked: false },
        { id: createId(), text: "File is in the correct .py format", checked: true },
        { id: createId(), text: "Filename matches the naming convention", checked: false },
        { id: createId(), text: "Code runs and sample tests pass", checked: false },
        { id: createId(), text: "Submission portal and instructions verified", checked: true },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: createId(),
      title: "Literary Analysis Essay: Identity in Contemporary Fiction",
      courseCode: "ENG 101",
      dueDate: daysFromNow(10, 23, 59),
      status: "To Do",
      instructions:
        "Write a 1,200–1,500 word literary analysis essay examining how a contemporary short story portrays identity formation. Use at least three scholarly sources, follow MLA 9 formatting, and include a Works Cited page. Your thesis should present a specific, arguable claim supported by textual evidence.",
      notes:
        "I’m considering using 'Interior Chinatown' excerpts discussed in class. Need to confirm source eligibility with TA during office hours.",
      referenceLinks: [
        { id: createId(), label: "Essay Rubric", url: "https://canvas.university.edu/courses/eng101/files/rubric-essay2" },
        { id: createId(), label: "MLA 9 Quick Guide", url: "https://owl.purdue.edu/owl/research_and_citation/mla_style/mla_formatting_and_style_guide/mla_general_format.html" },
        { id: createId(), label: "Library Database", url: "https://library.university.edu/databases/literature" },
      ],
      checklist: [
        { id: createId(), text: "Choose primary text and finalize thesis", completed: false },
        { id: createId(), text: "Find and annotate 3 scholarly sources", completed: false },
        { id: createId(), text: "Draft introduction and body paragraphs", completed: false },
        { id: createId(), text: "Format in MLA 9 and add Works Cited", completed: false },
        { id: createId(), text: "Proofread for clarity and citations", completed: false },
      ],
      submissionRules: {
        requiredFileFormat: ".docx or .pdf",
        filenamePattern: "LastName_ENG101_LiteraryAnalysis.pdf",
        filenameExample: "Garcia_ENG101_LiteraryAnalysis.pdf",
        submissionPortal: "Canvas > ENG 101 > Assignments > Essay 2",
        submissionSteps: [
          "Export the final essay as PDF (or DOCX if requested).",
          "Verify MLA formatting, page numbers, and Works Cited.",
          "Name the file using the required pattern.",
          "Upload to Canvas and confirm Turnitin receipt.",
        ],
      },
      preflightChecks: [
        { id: createId(), text: "Essay meets word count and includes thesis", checked: false },
        { id: createId(), text: "At least 3 scholarly sources cited", checked: false },
        { id: createId(), text: "File is in accepted format (.docx or .pdf)", checked: false },
        { id: createId(), text: "Filename matches the naming convention", checked: false },
        { id: createId(), text: "Uploaded to correct Canvas assignment", checked: false },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: createId(),
      title: "Lab Report 3: Acid-Base Titration",
      courseCode: "CHEM 110L",
      dueDate: daysFromNow(1, 9, 0),
      status: "Ready to Submit",
      instructions:
        "Prepare Lab Report 3 summarizing the acid-base titration experiment. Include Objective, Materials, Procedure, Data Table, Calculations, Results, Discussion, and Conclusion sections. Report measured concentrations with correct significant figures and discuss at least two sources of experimental error.",
      notes:
        "Double-check sig figs in Table 2. TA mentioned the discussion should explicitly compare calculated molarity to the expected value.",
      referenceLinks: [
        { id: createId(), label: "Lab Manual - Experiment 3", url: "https://chem.university.edu/labs/chem110l/exp3" },
        { id: createId(), label: "Lab Report Template", url: "https://chem.university.edu/labs/templates/lab-report.docx" },
        { id: createId(), label: "Significant Figures Refresher", url: "https://chem.libretexts.org/sig-figs" },
      ],
      checklist: [
        { id: createId(), text: "Complete all required report sections", completed: true },
        { id: createId(), text: "Insert data table and titration calculations", completed: true },
        { id: createId(), text: "Check significant figures and units", completed: true },
        { id: createId(), text: "Write discussion with two error sources", completed: true },
        { id: createId(), text: "Proofread and export final PDF", completed: true },
      ],
      submissionRules: {
        requiredFileFormat: ".pdf",
        filenamePattern: "LastName_CHEM110L_LabReport3.pdf",
        filenameExample: "Garcia_CHEM110L_LabReport3.pdf",
        submissionPortal: "Gradescope > CHEM 110L > Lab Report 3",
        submissionSteps: [
          "Export report as PDF and confirm all pages are included.",
          "Verify filename follows the required pattern.",
          "Upload to Gradescope and map pages to questions.",
          "Submit and save the confirmation email/screenshot.",
        ],
      },
      preflightChecks: [
        { id: createId(), text: "All required sections are present", checked: true },
        { id: createId(), text: "File is exported as PDF", checked: true },
        { id: createId(), text: "Filename matches the naming convention", checked: true },
        { id: createId(), text: "Gradescope page mapping completed", checked: false },
        { id: createId(), text: "Submission receipt saved", checked: false },
      ],
      createdAt: now,
      updatedAt: now,
    },
  ];
}
