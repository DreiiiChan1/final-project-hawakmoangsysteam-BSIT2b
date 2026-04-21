# CLFMS Database Schema

## Database: clfms (MongoDB Atlas)

## Collection: lostItems

| Field       | Type   | Required | Default | Description               |
|-------------|--------|----------|---------|---------------------------|
| itemName    | String | Yes      | -       | Name of the lost item     |
| description | String | Yes      | -       | Description of the item   |
| location    | String | Yes      | -       | Where the item was lost   |
| reportedBy  | String | Yes      | -       | Name of the reporter      |
| contactNo   | String | Yes      | -       | Reporter's contact number |
| status      | String | No       | 'lost'  | 'lost' or 'found'         |
| date        | Date   | No       | Now     | Date reported             |

## Seed Data
Sample data can be inserted by running:
`node seed.js` from the backend folder