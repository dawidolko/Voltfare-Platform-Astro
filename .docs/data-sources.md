# Data sources

Checked on 2026-11-30. Each source is checked again before v1.0.0: the endpoint, the rate limits, the terms and the attribution text.

| Source                 | What it gives                                           | Access                                                                   | Terms                                                |
| ---------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------- |
| EIPA (UDT)             | Polish charging stations, points, connectors and prices | To confirm: public map; third-party API access is being checked with UDT | Public register                                      |
| Open Charge Map API    | Charging station locations worldwide                    | Free key                                                                 | Open data, attribution required (licence per source) |
| EU Weekly Oil Bulletin | Petrol and diesel prices per EU country                 | Public download                                                          | European Commission reuse policy                     |

Refresh: every three hours.

## Rules

- A source that needs a key is called only by a job, never by the browser.
- Each job stays well inside the source's free limits and caches what it can.
- Each screen shows the source's attribution and the time of the last update.
