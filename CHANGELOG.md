# Changelog

## Unreleased

- **Runtime bundle (CloudTAK 14.2 and later).** `bundle/` builds CrossTAK as one uploadable
  bundle, so it can also load on the iPhone and Android CloudTAK apps. It does nothing when the
  compiled-in CrossTAK is there, and says so plainly when the server part does not match. The
  Marketplace source install is unchanged.

## 0.6.3

- **Works on CloudTAK 14.21.1 and newer.** CloudTAK 14.21.1 removed the default sign-in setting
  for routes. A route with none stopped the CloudTAK API from starting, and it restarted over and
  over. Every CrossTAK route now declares that it needs a signed-in user. On older CloudTAK
  nothing changes.

## 0.6.2

- **Share to a person on a linked server works again.** On CloudTAK 14.4.1 and newer, choosing
  Share on a person who came from a linked server did nothing. It now sends the point to that
  person over the link, as it did on older CloudTAK. Sharing to people on your home server is
  unchanged. (Until you update, use Send in the CrossTAK pane.)
- **Switching a linked server off clears its markers.** Before, the markers stayed on the map
  after you turned a linked server off. Now they leave the map at once. Markers from your other
  links stay. Turn the server back on and its markers come back.
- Repository checks only (no change for users): CodeQL and OpenSSF Scorecard scans, pinned
  GitHub Actions and a read-only token.

## 0.6.1

- **Light and dark mode.** The CrossTAK menu icon now follows CloudTAK's theme, so it no longer
  disappears on the dark panel. The close buttons on alert messages are readable in the light
  theme.
- **Clearer certificate name message.** If a linked server's certificate names something other
  than the address you typed (infra-TAK servers name `takserver`), the server card now says so.
  It tells you to click Edit on that server and which name to type in "Expected certificate
  name". The certificate authority is still checked.

## 0.6.0 (first public release)

CrossTAK shows other agencies' TAK Servers on your CloudTAK map. Each user links the servers
they already have an account on, so they work in one CloudTAK instead of one per agency.
Linked servers are separate, directly enrolled connections, not federation.

- **Per user.** Every link belongs to the person who made it, with their own certificate on
  that server. Nobody else sees the link or its data.
- **Link by address.** Enter the server's address and your username and password there.
  CrossTAK enrolls over port 8446, pins the server's CA for its streaming and API ports, and
  never stores the password. Linking from certificate files is also possible.
- **Live picture.** The linked server's CoT for your channels arrives on your map. Choose your
  channels there from the pane.
- **They see you.** Your position goes to each of your linked servers as your normal TAK
  position report (callsign, team, role).
- **Send to a person, a team or a Data Sync feed** on a linked server. CloudTAK's own Share to
  a person seen through a link also goes out over the link.
- **Data Sync.** Join and leave feeds on a linked server, see their items, and add to them.
- **Clean failure.** An expired or refused certificate stops the link with the reason; enroll
  again to fix it. When a CloudTAK user is erased, their links and stored certificates go too.

Known limits: CloudTAK's own Share of several features or of attachments, and chat, still go
to the home server only. Password-protected feeds are not supported yet. CloudTAK's native
Share / Broadcast / mission actions on a linked feature copy it to the home server (marked as
linked).
