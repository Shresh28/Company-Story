# Prompt 01

First go through the assignment requirements and the provided filings.json file. I want to understand what data we have, what information we can extract from it and what issues or inconsistencies are present. Don't start building the application yet. Save this prompt as ai-chats/prompt-01.md so we can maintain all our prompts for the submission.

# Prompt 02

Now that we understand the data, let's decide how the application should work. Suggest a simple application structure with the main sections, what each section should display and how the data will flow from the JSON to the dashboard. Don't start coding yet. Save this prompt in ai-chats/prompt-02.md.

# Prompt 03

Now let's finalise the application structure and decide how we will build each section. Keep it simple and don't start coding yet. Also, from now on, save all the prompts I give you in a single file named `ai-chats/prompts.md`, adding each new prompt at the end with its number. Move the existing prompt-01.md and prompt-02.md content into that file and remove the separate files. Don't create any more individual prompt files.\


# Prompt 04

Now let's start building the project using React and CSS

First set up the project structure and create the basic dashboard layout with the company header and navigation for all five sections

Keep the design clean and professional and make sure it works on both desktop and mobile

Don't build all the features yet just complete the initial setup and check that everything is working

Also add this prompt to ai-chats/prompts.md

# Prompt 05

Now let's work on the data processing part

Connect the provided filings.json file to the React application and process all the filing records

Handle duplicate filings and revised accounts properly and normalize dates and monetary values

Calculate the financial metrics and identify data issues without changing the original records

Make sure the processed data can be used by all five dashboard sections

Test everything and add this prompt to ai-chats/prompts.md

# Prompt 06

Now let's build the Overview section using the processed company data

Show the company details and important information through summary cards including latest revenue profit shareholders and incorporation date

Also add a section for important company highlights and recent events

Make sure all values come from the processed data and handle missing values properly

Keep the design clean and consistent with the existing dashboard

Test it and add this prompt to ai-chats/prompts.md

# Prompt 07

Now let's build the Financials section using the processed data

Show yearly revenue and profit trends using interactive charts and include profit margins and year over year growth

Clearly highlight years with losses and unusual financial changes

Also show the financial year and filing reference for the figures so the user can understand where the data comes from

Handle missing years and revised accounts properly without showing misleading values

Keep the design consistent with the Overview section and test everything

Add this prompt to ai-chats/prompts.md

# Prompt 08

Now let's build the Timeline section using the processed filing data

Show all important company events in chronological order including incorporation director changes loans share allotments and loan repayments

Each event should show its date title description and filing reference

Make the timeline easy to read and handle events with missing dates properly

Also highlight any conflicting dates without hiding the original information

Keep the design consistent with the existing dashboard and test everything

Add this prompt to ai-chats/prompts.md

# Prompt 09

Now let's build the Governance section using the processed filing data

Show director appointments and departures along with shareholder count changes and share allotment details

Make it easy to understand how the company's management and ownership changed over the years

Include filing dates and references wherever available and handle missing information properly

Keep the design consistent with the existing dashboard and test everything

Add this prompt to ai-chats/prompts.md

# Prompt 10

Now let's build the Data Quality section using the processed filing data

Show all identified data issues including duplicate filings revised accounts missing financial years unusual financial changes inconsistent dates and loan chronology conflicts

For each issue explain what the problem is how we handled it and which filing is affected

Allow users to view the original filing details and make sure no original data is silently changed

Keep the design consistent with the existing dashboard and test everything

Add this prompt to ai-chats/prompts.md

# Prompt 11

Let's do a final check of the entire Company Story Dashboard before deployment

Go through all five sections and make sure everything is working correctly including the financial calculations filing references and data quality checks

Check that the original filing data has not been changed and all data processing can be traced back to the source filings

Pay special attention to the mobile view and make sure the dashboard works properly on phones tablets and desktops

Check for horizontal scrolling broken layouts overlapping cards charts that don't fit and navigation issues on smaller screens

Also test missing data empty states invalid inputs and long content to make sure nothing breaks

Make sure the dashboard is easy to understand for someone opening it for the first time and keep the design consistent across all sections

Fix any issues you find without adding unnecessary features or changing parts that are already working

Run the tests and production build again and share a summary of the checks fixes and results

Add this prompt to ai-chats/prompts.md

# Prompt 12

Before deploying the Company Story Dashboard I want to run and review the complete project locally

Start the application and make sure all five sections are working properly

Help me verify the overview financials timeline governance and data quality sections

Check the navigation charts filters expandable filing details and mobile layout

Make sure the application loads correctly and there are no console errors or broken features

Do not push anything to GitHub or deploy the project yet

Do not make unnecessary changes to the existing working code

Once everything is running tell me how to access it locally and what I should check manually

Add this prompt to ai-chats/prompts.md

## Prompt 13

Now let's upload the completed Company Story Dashboard to my GitHub repository

Use this repository [https://github.com/Shresh28/Company-Story](https://github.com/Shresh28/Company-Story)

Check the current Git status and make sure all the latest project files are included

Check the existing remote repository and branch before pushing so that no existing work or commit history gets overwritten

Make sure node_modules dist unnecessary temporary files and environment secrets are handled correctly

Commit the final project changes with a clear commit message and push them to the main branch

Do not use force push or delete any existing repository content

After pushing verify that the latest commit and project files are visible on GitHub

Add this prompt to ai-chats/prompts.md
