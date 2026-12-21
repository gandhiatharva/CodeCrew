// The languages users can run: the name paiza.io uses for each, and the code a new editor starts with.
// The keys match Monaco editor's language ids, so the frontend can use them directly.

const languages = {
  python: {
    label: "Python",
    paizaName: "python3",
    starterCode: `print("Hello, CodeCrew!")
`,
  },
  javascript: {
    label: "JavaScript",
    paizaName: "javascript",
    starterCode: `console.log("Hello, CodeCrew!");
`,
  },
  cpp: {
    label: "C++",
    paizaName: "cpp",
    starterCode: `#include <iostream>

int main() {
    std::cout << "Hello, CodeCrew!" << std::endl;
    return 0;
}
`,
  },
  c: {
    label: "C",
    paizaName: "c",
    starterCode: `#include <stdio.h>

int main() {
    printf("Hello, CodeCrew!\\n");
    return 0;
}
`,
  },
  // Java: the class with main() must be called Main (paiza.io saves the code as Main.java).
  java: {
    label: "Java",
    paizaName: "java",
    starterCode: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, CodeCrew!");
    }
}
`,
  },
};

export const DEFAULT_LANGUAGE = "python";

// Object.hasOwn, not languages[language], so built-in names like "toString" don't count.
export function isSupportedLanguage(language) {
  return Object.hasOwn(languages, language);
}

export default languages;
