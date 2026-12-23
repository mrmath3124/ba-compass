"""Building names, blurbs and Solve cards. Each card points at resources by exact title."""
import json, sys
OUT = sys.argv[1]
res = json.load(open(f'{OUT}/resources.json'))
by_title = {}
for r in res:
    by_title.setdefault(r['t'], r)

B = [
 ('business', 'Business Office', '#b5523b', 'Budget, purchasing, accounts, reporting and the Board Secretary\'s reports.', [
   ('Is this purchase over the bid threshold?',
    'Start with the current threshold notice, then the purchase order chart that matches whether your district has a QPA.',
    ['LFN 2025-08 Contracting Threshold Adjustments', 'Purchase Order Requirement Chart - QPA', 'Purchase Order Requirement Chart - No QPA']),
   ('Which account do I code this to?',
    'Search the 2026-27 Uniform Minimum Chart of Accounts by a word or a number.',
    ['@accounts']),
   ('Hiring a professional or an extraordinary, unspecifiable service (EUS)?',
    'Follow the EUS flowchart, then check the State Comptroller\'s EUS guidance and the pay-to-play disclosure form.',
    ['Professional Service EUS Flowchart', 'Public School Contracts Law - EUS Guidance', 'Political Contribution Disclosure (PCD) Form - Chapter 271']),
   ('Something broke and it can\'t wait for a bid?',
    'Use the emergency contract procedure and keep the paperwork it lists. The statute is N.J.S.A. 18A:18A-7.',
    ['Emergency Contract Procedures']),
   ('Does this contract need to go to the State Comptroller?',
    'Check the current OSC thresholds, then submit through the OSC online form if it qualifies.',
    ['OSC Notice of Threshold Updates', 'Submit a Contract for Review by OSC (online form)', 'OSC Reporting Limits']),
   ('Putting a bid out this month?',
    'Use the current boilerplate and check the bid acceptance calendar for dates the paper can publish.',
    ['GS Bid Boilerplate', 'Public Works Bid Boilerplate', '2027 Bid Acceptance Calendar', 'The Bid Opening Process']),
 ]),
 ('law', 'Law & Board', '#64748b', 'Board meetings, resolutions, ethics, records and school law.', [
   ('Reorganization meeting coming up?',
    'Work from the reorganization FAQ and agenda list, and have the oath of office ready.',
    ['Reorganization FAQ', 'Reorganization Agenda Items', 'Oath of Office', 'Organization Meeting Appointments and Resolutions']),
   ('A board member has a conflict on a vote?',
    'See the abstentions guidance. If too few members can vote, the Doctrine of Necessity resolution is the tool.',
    ['Abstentions', 'Invoking the Doctrine of Necessity']),
   ('Moving money into a reserve or between funds?',
    'Use the sample resolutions for year-end transfers.',
    ['Transfer of Current Year Surplus to Reserve', 'Transfer 30 to 40', 'Year End Action Items']),
   ('Accepting the annual audit?',
    'Use the acceptance resolution, then file the synopsis and corrective action plan on time (see Remember).',
    ['Acceptance of Audit']),
 ]),
 ('transport', 'Transportation', '#c08a4a', 'Routes, contracts, bus safety, DRTRS and transportation aid.', [
   ('Renewing a bus contract?',
    'Use the renewal workbook and the contract documents checklist so the file is complete.',
    ['Student Transportation Contract Renewals', 'Student Transportation Contract Documents Checklist (PT-1)']),
   ('Bidding routes?',
    'Start from the NJDOE bid specifications and bid forms, and the guide to contracting transportation services.',
    ['Bid Specifications, Transportation To and From School', 'Bid Forms, Transportation To and From School', 'Contracting Student Transportation Services (guide)']),
   ('Just ran a bus evacuation drill?',
    'Report it to the Board on the NJDOE form.',
    ['Report of Completion of School Bus Emergency Evacuation Drill to the Board']),
   ('DRTRS questions?',
    'Read the October DRTRS memo and FAQ, then sign in to Homeroom.',
    ['October 2025 DRTRS memo', 'DRTRS Frequently Asked Questions (Homeroom)']),
   ('Driver or bus requirements?',
    'The MVC pages cover school bus driver endorsements, driver requirements and inspections.',
    ['MVC School Bus Driver Requirements', 'MVC School Bus Driver S Endorsement Requirements', 'MVC School Bus Inspections']),
 ]),
 ('buildings', 'Buildings', '#8b95a3', 'Maintenance, health and safety, indoor air, renovations and energy.', [
   ('Health and safety checklist due?',
    'NJDOE posts the checklist and instructions. Non-QSAC districts file each building, then the Statement of Assurance (dates in Remember).',
    ['Health and Safety Evaluation of School Buildings', 'Health and Safety Guidance Checklist Instructions']),
   ('Indoor air quality complaint?',
    'PEOSH\'s IAQ standard applies. Use the IAQ checklist and make sure your designated person is trained.',
    ['PEOSH Indoor Air Quality Standard, N.J.A.C. 12:100-13', 'IAQ Checklist', 'Model Indoor Air Quality Program', 'IAQ Designated Person Training']),
   ('Renovating while school is open?',
    'PEOSH has a renovation policy and a checklist for work in occupied buildings.',
    ['PEOSH Policy on Building Renovation', 'Renovation and Construction Checklist', 'Renovation and Construction in Schools']),
   ('Comprehensive maintenance plan and M-1?',
    'Use the NJDOE program page and the sample CMP and M-1. Your County Office sends the current-year templates.',
    ['NJDOE Comprehensive Maintenance Program page', 'Comprehensive Maintenance Plan and M-1 (sample)']),
 ]),
 ('grounds', 'Grounds', '#2f6b4f', 'Pest management, fields, playgrounds and outdoor work.', [
   ('Applying a pesticide?',
    'Send the 72-hour notice, post the sign, and keep the application record.',
    ['IPM 72-Hour Notification Form', 'IPM Posting Sign Form', 'Pesticide Application Record Forms']),
   ('Emergency pesticide application?',
    'Use the emergency notification form.',
    ['IPM Emergency Pesticide Application Notification']),
   ('Start of the year?',
    'Send the annual IPM notice to parents and staff.',
    ['IPM Annual Notification Form (parents and staff)']),
   ('Need an IPM policy or plan?',
    'NJDEP has a model policy, model plan and guidance.',
    ['Model School IPM Policy', 'Model School IPM Plan', 'Guidance for Creating a School IPM Plan']),
 ]),
 ('risk', 'Risk', '#c7a34a', 'Workplace safety, Right to Know, storms and FEMA.', [
   ('A staff member got hurt at work?',
    'Record it on the NJOSH 300 log, and post the 300A annual summary as its instructions require.',
    ['NJOSH 300 Log of Work-Related Injuries and Illness', 'NJOSH 300A Annual Summary', 'NJOSH 300 Sample Completed Log']),
   ('Right to Know survey time?',
    'Read this year\'s survey instructions and FAQs, and hand out the employee brochure.',
    ['2025 RTK Survey Instructions', 'RTK Survey FAQs', 'Right to Know Employee Brochure (English)']),
   ('Storm damage?',
    'Start with the storm response notice and the NJOEM FEMA forms.',
    ['LFN 2026-04 Storm Response & Recovery: Budget and', 'FEMA Resources and Forms (NJOEM)']),
   ('Which safety poster must be up?',
    'PEOSH requires the public employee safety poster.',
    ['PEOSH Required Poster: Public Employee Safety (WPS-35)']),
 ]),
 ('insurance', 'Insurance', '#1d4ed8', 'Health benefits, Chapter 44 and employee coverage reporting.', [
   ('Chapter 44 submission?',
    'Use the sample spreadsheet and the state FAQ, then file in Homeroom.',
    ['Chapter 44 Spreadsheet (sample)', 'P.L. 2020 Chapter 44 (NJ EHP FAQ)']),
   ('Thinking about joining SEHBP?',
    'See the SEHBP rates page and the sample resolution.',
    ['NJSEHBP (including rates)', 'Sample Resolution to Participate in SEHBP']),
 ]),
 ('security', 'Security', '#2f6fa3', 'Building security, Alyssa\'s Law and safety grants.', [
   ('Alyssa\'s Law and security grants?',
    'Start with NJASBO\'s summary.',
    ['Alyssa\'s Law Compliance and School Security Grants']),
 ]),
 ('technology', 'Technology', '#3d4b63', 'E-Rate, data systems and technology purchasing.', [
   ('E-Rate?',
    'USAC runs the E-Rate program.',
    ['Universal Service Administrative Co. (USAC / E-Rate)']),
 ]),
 ('lounge', 'BA Lounge', '#7c5c8a', 'Support for you: NJASBO membership, wellness and colleagues.', [
   ('Need someone to talk to?',
    'NJASBO membership includes member assistance. See the member benefits page for how to reach it.',
    ['2025-2026 Member Benefits', 'Member Benefits / Join page (what members get)']),
 ]),
]

out, missing = [], []
for key, name, color, blurb, cards in B:
    cc = []
    for q, a, refs in cards:
        links = []
        for t in refs:
            if t == '@accounts':
                links.append({'n': 'Open account search', 'u': 'accounts.html'}); continue
            r = by_title.get(t) or next((x for x in res if x['t'].startswith(t)), None)
            if r: links.append({'n': r['t'], 'u': r['u'], 'm': r['m']})
            else: missing.append((key, t))
        cc.append({'q': q, 'a': a, 'l': links})
    out.append({'k': key, 'n': name, 'c': color, 'd': blurb, 's': cc})
json.dump(out, open(f'{OUT}/buildings.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('missing refs:', missing)
