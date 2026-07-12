# BLOCK 1. BUILD THE NOTION WORKSPACE

Run once. Prerequisite for all other blocks. Read 00-MASTER-BRIEF.md first.

## GOAL

Create three linked Notion databases under a page called "Next Stage S2 ProducerOS".

## DATABASE 1: Episodes (24 rows, pre-created NS2-E01 to NS2-E24)

| Property     | Type     | Notes                                             |
| ------------ | -------- | ------------------------------------------------- |
| Episode ID   | Title    | NS2-E01 format                                    |
| Status       | Select   | The 8 pipeline values from master brief, in order |
| Race hook    | Relation | -> Races DB                                       |
| Guest        | Relation | -> Guests DB                                      |
| Record date  | Date     | Synced manually with Google Calendar              |
| Publish date | Date     |                                                   |
| Brief link   | URL      | Filled by Block 2                                 |
| Red flag     | Checkbox | Anything blocking                                 |
| Notes        | Text     |                                                   |

## DATABASE 2: Guests

| Property     | Type     | Notes                                                       |
| ------------ | -------- | ----------------------------------------------------------- |
| Name         | Title    |                                                             |
| Role         | Select   | Rider / DS / Journalist / Specialized staff / Other         |
| Contact      | Email    |                                                             |
| Status       | Select   | Target / Invited / Chased / Confirmed / Declined / Recorded |
| Availability | Text     | Free text from replies                                      |
| Last contact | Date     | Updated by Block 3                                          |
| Episode      | Relation | -> Episodes DB                                              |

## DATABASE 3: Races

| Property        | Type     | Notes                             |
| --------------- | -------- | --------------------------------- |
| Race            | Title    |                                   |
| Date            | Date     | Start-end range                   |
| Tier            | Select   | Monument / GT / WorldTour / Other |
| Data source URL | URL      | Results page                      |
| Covered by      | Relation | -> Episodes DB                    |

## VIEWS TO CREATE

- Episodes: Board view grouped by Status (this is the producer's main screen)
- Episodes: Calendar view on Record date
- Guests: Table filtered Status != Recorded, sorted by Last contact ascending
  (oldest contact first = who needs chasing)

## DONE WHEN

- All 3 databases exist with exact property names above
- 24 episode rows exist, all Status = Slotted
- Views created
- Reply with the URL of the parent page and a one-line confirmation per database
