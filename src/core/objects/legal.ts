// These are copied directly from the AppAPI as a copy responsible directly for this version
// These are used in the event that AppAPI is offline during setup or no longer exists
// This can also be used as a direct, minimum policy backup for this exact app version

import { PolicyDocument } from "../../types/appAPI";

export const bundledPrivacy = {
  id: "privacy",
  version: 1,
  effectiveDate: "2026-12-13",
  requiresReaccept: true,
  contact: {
    email: "reach@clarioncorp.net",
    discord: "ClarionCorp Discord server"
  },
  sections: [
    {
      id: "overview",
      title: "Overview",
      blocks: [
        {
          type: "paragraph",
          text: "This policy explains what Ai.Mi App (\"the App\") reads, stores, and sends, and why. The App is a desktop companion for Omega Strikers (\"OS\"), built and operated by ClarionCorp (\"we\", \"us\")."
        },
        {
          type: "paragraph",
          text: "**Contact:** reach@clarioncorp.net, or ask us directly on Discord via [clarioncorp.net/discord](https://clarioncorp.net/discord)."
        },
        {
          type: "paragraph",
          text: "You must accept this policy during the App's setup before it sends anything to our services. Ai.Mi App is a fan-made project and is not affiliated with or endorsed by Odyssey Interactive."
        }
      ]
    },
    {
      id: "pats",
      title: "Player Access Tokens (PATs)",
      blocks: [
        {
          type: "paragraph",
          text: "A PAT is how we confirm you are the OS player you say you are. It works like this:"
        },
        {
          type: "list",
          ordered: true,
          items: [
            "The App reads your Odyssey authentication tokens from your OS installation and sends them to our private API in a \"PAT request\".",
            "Our API asks Odyssey Interactive which player those tokens belong to.",
            "If Odyssey confirms your identity, our API issues a PAT. Your Odyssey auth tokens are deleted as soon as the request finishes, regardless if it succeeds or fails.",
            "The App signs all later requests with the PAT, so your identity doesn't need to be re-checked each time."
          ]
        },
        {
          type: "paragraph",
          text: "A PAT is valid for 3 days. Each time you open the App, it requests a new PAT or renews the current one. PAT requests happen automatically once you accept this policy, and the App needs them to work."
        }
      ]
    },
    {
      id: "local-data",
      title: "Data on your computer",
      blocks: [
        {
          type: "paragraph",
          text: "The App can automatically read these OS files on your computer:"
        },
        {
          type: "table",
          columns: [
            "File",
            "Why the App reads it"
          ],
          rows: [
            [
              "Your Odyssey auth tokens",
              "To request a PAT (see above)"
            ],
            [
              "Your OS game logs",
              "To build bug reports you choose to send"
            ],
            [
              "Your OS game directory",
              "To locate the game and to install, update, and remove UE4SS"
            ]
          ]
        },
        {
          type: "paragraph",
          text: "The App keeps a local database on your computer. It holds your settings, app data, and your Discord ID if you've linked Discord to your OS account in-game (the App gets the ID from the Odyssey API). Your Discord ID stays on your computer unless you send a bug report. You can clear the local database from the App's settings or by deleting the SQL file manually."
        },
        {
          type: "paragraph",
          text: "The App runs a small local server that powers the OBS overlay. It runs only on your own computer (localhost) and isn't used to send data to us."
        }
      ]
    },
    {
      id: "api-data",
      title: "Data processed by our private API",
      blocks: [
        {
          type: "paragraph",
          text: "Our private cloud API receives the following data during normal use. This happens automatically after you accept this policy."
        },
        {
          type: "table",
          columns: [
            "Data",
            "Purpose"
          ],
          rows: [
            [
              "OS username",
              "Identifying your account"
            ],
            [
              "Game states",
              "Live match features"
            ],
            [
              "Basic app info (version, etc.)",
              "Compatibility and update checks"
            ],
            [
              "Entire matches (what you see in one Match History entry)",
              "Match history and stat backups & for displaying on ClarionCorp"
            ],
            [
              "Odyssey auth tokens",
              "PAT verification only; deleted when the request finishes"
            ]
          ]
        },
        {
          type: "paragraph",
          text: "Before you accept, the App downloads the current version of this policy from our API. That request contains no account or game data."
        },
        {
          type: "paragraph",
          text: "When the App starts, it sends its version to our API to check for updates. Our API compares that version with the latest release on GitHub and tells the App if an update is available. The App never installs updates on its own. You install them yourself."
        },
        {
          type: "paragraph",
          text: "Every request to our API logs your IP address in our server logs. These logs are kept separately from our database. Your IP address is only saved to our database if a request triggers our fraud or spam safeguards.",
        },
        {
          type: "callout",
          tone: "info",
          text: "Bug reports are only sent when you choose to send one."
        },
        {
          type: "paragraph",
          text: "A bug report includes:"
        },
        {
          type: "list",
          items: [
            "Your Discord ID, only if it's linked to your OS account in-game",
            "Your operating system",
            "Resolved file paths (game directory & temp folder)",
            "The names of files in your game directory",
            "The App's latest log file contents"
          ]
        }
      ]
    },
    {
      id: "third-parties",
      title: "Third-party services and software",
      blocks: [
        {
          type: "paragraph",
          text: "The App and our API automatically communicate with the services below. Each one follows its own privacy policy."
        },
        {
          type: "list",
          items: [
            "**ClarionCorp:** Our API and the clarioncorp.net stats site. See the [ClarionCorp Privacy Policy](https://clarioncorp.net/legal/privacy).",
            "**Odyssey Interactive:** Used to verify your identity for PATs and to get your OS player data. See the [Odyssey Interactive Privacy Policy](https://www.odysseyinteractive.gg/privacy-policy).",
            "**GitHub:** Our API checks GitHub for the latest App release, and none of your data is sent in that check. The App itself doesn't contact GitHub. When an update is available, the App shows a button that opens the GitHub release page in your browser. See the [GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).",
            "**Discord:** Discord Rich Presence shares your current game status with the Discord app on your computer. What Discord shows to others is covered by the [Discord Privacy Policy](https://discord.com/privacy)."
          ]
        },
        {
          type: "callout",
          tone: "warning",
          text: "**UE4SS is required.** The App needs UE4SS, a third-party open-source tool that we did not make, to read in-game data. The App installs UE4SS into your OS game directory and changes files there to do so. UE4SS is released under its own [license](https://github.com/UE4SS-RE/RE-UE4SS/blob/main/LICENSE). The App's setup also tells you about UE4SS before installing it (Setup Page 2)."
        }
      ]
    },
    {
      id: "public-data",
      title: "Public data",
      blocks: [
        {
          type: "paragraph",
          text: "Ranked and Normal matches sent to our API are shown publicly on ClarionCorp. Other match types are not shown publicly."
        }
      ]
    },
    {
      id: "retention",
      title: "Retention and deletion",
      blocks: [
        {
          type: "paragraph",
          text: "We keep data indefinitely. You can ask us to delete your App-specific data at any time. Email reach@clarioncorp.net or ask us directly on the ClarionCorp Discord."
        }
      ]
    },
    {
      id: "what-we-dont-do",
      title: "What we don't do",
      blocks: [
        {
          type: "list",
          items: [
            "We do not sell any data.",
            "We do not use data to directly or maliciously violate anyone's privacy. For example, we don't link alt accounts together."
          ]
        }
      ]
    },
    {
      id: "permissions",
      title: "System permissions",
      blocks: [
        {
          type: "paragraph",
          text: "You can view all of the App's system API permissions in its [capabilities file on GitHub](https://github.com/ClarionCorp/app/blob/v2-stable/src-tauri/capabilities/default.json)."
        }
      ]
    },
    {
      id: "age",
      title: "Age requirement",
      blocks: [
        {
          type: "paragraph",
          text: "You must be at least 13 years old and old enough to use Steam and play Omega Strikers where you live."
        }
      ]
    },
    {
      id: "changes",
      title: "Changes to this policy",
      blocks: [
        {
          type: "paragraph",
          text: "We may update this policy. When we do, we'll change the effective date at the top. If a change affects what data the App sends, you'll be asked to accept the updated policy in the App."
        }
      ]
    }
  ]
} satisfies PolicyDocument