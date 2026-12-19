# Reading Bedrock line by line

Start with [server.js](src/server.js). Read the comment above each statement, then follow its imports. The JavaScript, SQL, CSS and configuration files carry their own notes. The links below cover JSON, the HTML inside JavaScript strings and the documentation without changing what the browser receives. Blank lines and closing delimiters simply separate or finish the preceding block.

## package.json

| Source line | What it does |
| --- | --- |
| [1](package.json#L1) | Open the object npm reads to understand this project. |
| [2](package.json#L2) | Identify the package locally as bedrock. |
| [3](package.json#L3) | Record the current project version. |
| [4](package.json#L4) | Prevent accidental publication to the npm registry. GitHub visibility is separate. |
| [5](package.json#L5) | Use ES modules so JavaScript files can use import and export. |
| [6](package.json#L6) | Describe the supported runtime. |
| [7](package.json#L7) | Declare Node 26 or newer for the built-in features this demo uses. |
| [8](package.json#L8) | Close the runtime requirements. |
| [9](package.json#L9) | Define shortcuts that npm can run. |
| [10](package.json#L10) | npm start loads .env if present and starts the web server. |
| [11](package.json#L11) | npm run admin uses the same required settings to create the first administrator. |
| [12](package.json#L12) | npm test runs Node's built-in test discovery. |
| [13](package.json#L13) | Close the scripts section. |
| [14](package.json#L14) | Close the package object. |

## src/views.js

| Source line | What it does |
| --- | --- |
| [2](src/views.js#L2) | Load the server-side balance calculation. |
| [4](src/views.js#L4) | Generate a separate random identifier for each transfer form. |
| [7](src/views.js#L7) | Escape text before inserting it into HTML. |
| [9](src/views.js#L9) | Convert the value to a string so the replacements work. |
| [11](src/views.js#L11) | Handle ampersands first so later entities are not escaped twice. |
| [13](src/views.js#L13) | Prevent text from starting an HTML tag. |
| [15](src/views.js#L15) | Display the closing angle bracket literally. |
| [17](src/views.js#L17) | Keep double quotes inside a quoted attribute. |
| [19](src/views.js#L19) | Handle apostrophes as well. |
| [22](src/views.js#L22) | Reuse the same mountain mark and name on public and private pages. |
| [23](src/views.js#L23) | Group the logo and text in a flex row. |
| [24](src/views.js#L24) | Draw a scalable mountain. The adjacent name already identifies it for screen readers. |
| [25](src/views.js#L25) | Paint a translucent distant ridge. |
| [26](src/views.js#L26) | Paint the darker near face. |
| [27](src/views.js#L27) | Fill the snowcap. |
| [28](src/views.js#L28) | Begin the outline of the summit. |
| [29](src/views.js#L29) | Leave the interior visible. |
| [30](src/views.js#L30) | Use the inherited accent color. |
| [31](src/views.js#L31) | Set the outline thickness. |
| [32](src/views.js#L32) | Round the joins at the summit. |
| [33](src/views.js#L33) | Move to the left shoulder and draw up and back down. |
| [36](src/views.js#L36) | Show the name beside the icon. |
| [41](src/views.js#L41) | Include the server's anti-forgery value when submitting a form. |
| [42](src/views.js#L42) | Submit the form token as an invisible field. |
| [46](src/views.js#L46) | Reuse a labeled password input with the right autocomplete hint. |
| [47](src/views.js#L47) | Wrap the input so clicking the label focuses it. |
| [48](src/views.js#L48) | Display the caller's field caption. |
| [49](src/views.js#L49) | Start the input element. |
| [50](src/views.js#L50) | Mask typed characters on screen. |
| [51](src/views.js#L51) | Set the key the server reads. |
| [52](src/views.js#L52) | Ask the browser to require a value. |
| [53](src/views.js#L53) | Hint whether a password manager should fill or generate a password. |
| [54](src/views.js#L54) | Bound browser input length. The server checks Unicode code points separately. |
| [60](src/views.js#L60) | Wrap a page fragment in a complete document with a default light theme. |
| [62](src/views.js#L62) | Use a multiline string so the browser receives HTML without the server code. |
| [63](src/views.js#L63) | Request standards mode. |
| [64](src/views.js#L64) | Declare English and attach the selected theme. |
| [65](src/views.js#L65) | Decode the document as UTF-8. |
| [66](src/views.js#L66) | Use the phone's actual viewport width. |
| [67](src/views.js#L67) | Escape the title before showing it on the tab. |
| [68](src/views.js#L68) | Load the shared styles. |
| [69](src/views.js#L69) | Begin the visible content. |
| [70](src/views.js#L70) | Insert the HTML assembled by the renderer. |
| [77](src/views.js#L77) | Render the public form using flags for sign-up and the optional error message. |
| [79](src/views.js#L79) | Use the same wording for the heading and submit button. |
| [81](src/views.js#L81) | Pass the title and form markup to the document wrapper. |
| [83](src/views.js#L83) | Supply the browser tab title. |
| [85](src/views.js#L85) | The left panel explains the demo and the right panel contains the form. |
| [86](src/views.js#L86) | Start the two-panel entry layout. |
| [87](src/views.js#L87) | Open the introductory panel. |
| [88](src/views.js#L88) | Insert the shared logo. |
| [89](src/views.js#L89) | Group the headline with its explanation. |
| [90](src/views.js#L90) | Identify the demo. |
| [91](src/views.js#L91) | Start the main heading. |
| [92](src/views.js#L92) | Display its first word. |
| [93](src/views.js#L93) | Force a line break. |
| [94](src/views.js#L94) | Finish the heading text. |
| [96](src/views.js#L96) | Explain that the funds are simulated. |
| [98](src/views.js#L98) | Keep spacing around the slash. |
| [100](src/views.js#L100) | Start the form panel. |
| [101](src/views.js#L101) | Choose the POST destination according to the current mode. |
| [102](src/views.js#L102) | Label the demo. |
| [103](src/views.js#L103) | Display the mode as a heading. |
| [104](src/views.js#L104) | Check for a server message. |
| [105](src/views.js#L105) | Build the warning fragment only if needed. |
| [106](src/views.js#L106) | Escape the message and announce it as an alert. |
| [108](src/views.js#L108) | Otherwise insert no warning. |
| [109](src/views.js#L109) | Attach the guest form token. |
| [110](src/views.js#L110) | Associate the caption and field. |
| [111](src/views.js#L111) | Show the requested information. |
| [112](src/views.js#L112) | Begin the email input. |
| [113](src/views.js#L113) | Require an entry. |
| [114](src/views.js#L114) | Enable basic browser email checks. |
| [115](src/views.js#L115) | Tell password managers the email identifies the account. |
| [116](src/views.js#L116) | Send the value as form.email. |
| [117](src/views.js#L117) | Match the server email length limit. |
| [120](src/views.js#L120) | Choose a password manager hint for sign-in or registration. |
| [121](src/views.js#L121) | Show length guidance when creating a password. |
| [122](src/views.js#L122) | Submit the form using its current title. |
| [123](src/views.js#L123) | Check whether registration is enabled. |
| [124](src/views.js#L124) | If enabled, offer a link between the two modes. |
| [125](src/views.js#L125) | Give the link its own paragraph. |
| [126](src/views.js#L126) | Point to the other public form. |
| [127](src/views.js#L127) | Choose the appropriate link label. |
| [131](src/views.js#L131) | Leave the switch out when registration is disabled. |
| [140](src/views.js#L140) | Create one reusable formatter for US dollar amounts. |
| [142](src/views.js#L142) | Convert integer cents to dollars only for display. |
| [145](src/views.js#L145) | Build the accounts screen from the signed-in account and any validation error. |
| [147](src/views.js#L147) | Ask the banking module for both balances. |
| [149](src/views.js#L149) | Query history separately so the display limit never affects balance calculations. |
| [151](src/views.js#L151) | Select only the two fields displayed, newest 20 entries first. |
| [153](src/views.js#L153) | Bind the authenticated owner and return every matching row up to that limit. |
| [166](src/views.js#L166) | Render the summary, movement form and filterable history together. |
| [167](src/views.js#L167) | Group the three account cards. |
| [168](src/views.js#L168) | Open the first panel. |
| [169](src/views.js#L169) | Label the source balance. |
| [170](src/views.js#L170) | Format checking for display. |
| [172](src/views.js#L172) | Open the second panel. |
| [173](src/views.js#L173) | Name the savings balance. |
| [174](src/views.js#L174) | Format savings for display. |
| [176](src/views.js#L176) | Highlight the total card. |
| [177](src/views.js#L177) | Name the combined amount. |
| [178](src/views.js#L178) | Add the two integer balances before formatting. |
| [181](src/views.js#L181) | Open the money movement section. |
| [182](src/views.js#L182) | Name the action. |
| [183](src/views.js#L183) | Check for a transfer validation error. |
| [184](src/views.js#L184) | Render a message only after a rejected request. |
| [185](src/views.js#L185) | Escape and announce the reason. |
| [187](src/views.js#L187) | Otherwise omit the message. |
| [188](src/views.js#L188) | Send the fields to the banking route. |
| [189](src/views.js#L189) | Include the session-specific form token. |
| [190](src/views.js#L190) | Give this form its own random ID so a retry cannot create a second transfer. |
| [191](src/views.js#L191) | Associate the dropdown with a caption. |
| [192](src/views.js#L192) | Explain what the user chooses. |
| [193](src/views.js#L193) | Send the selected source as form.from. |
| [194](src/views.js#L194) | Use checking as the default source. |
| [195](src/views.js#L195) | Offer the reverse direction. |
| [198](src/views.js#L198) | Label the amount field. |
| [199](src/views.js#L199) | Specify the currency. |
| [200](src/views.js#L200) | Suggest a decimal keyboard while leaving exact validation to the server. |
| [202](src/views.js#L202) | Submit the transfer. |
| [205](src/views.js#L205) | Begin the history panel. |
| [206](src/views.js#L206) | Place the heading beside the search box. |
| [207](src/views.js#L207) | Name the list. |
| [208](src/views.js#L208) | Submit a GET form so the server can filter the latest 20 transfers. |
| [221](src/views.js#L221) | Show the table only when there are matches. |
| [222](src/views.js#L222) | Build the table only if there are rows. |
| [223](src/views.js#L223) | Let wide tables scroll horizontally. |
| [224](src/views.js#L224) | Represent history as tabular data. |
| [225](src/views.js#L225) | Separate headings from the data rows. |
| [226](src/views.js#L226) | Open the header row. |
| [227](src/views.js#L227) | Name the source and destination column. |
| [228](src/views.js#L228) | Specify the time zone. |
| [229](src/views.js#L229) | Name the value column. |
| [232](src/views.js#L232) | Start the server-filtered rows. |
| [233](src/views.js#L233) | Read the current user's recent transfers. |
| [234](src/views.js#L234) | Transform each database row into HTML. |
| [235](src/views.js#L235) | Use r for the current transfer. |
| [236](src/views.js#L236) | Open one record. |
| [237](src/views.js#L237) | Choose the arrow direction from the sign. |
| [238](src/views.js#L238) | Start the timestamp cell. |
| [239](src/views.js#L239) | Format the stored milliseconds in UTC to minute precision. |
| [241](src/views.js#L241) | Display magnitude because the direction is already visible. |
| [245](src/views.js#L245) | Concatenate the generated rows without commas. |
| [250](src/views.js#L250) | Skip the table when there are no matching entries. |
| [251](src/views.js#L251) | Show a message only when no rows are visible. |
| [252](src/views.js#L252) | Distinguish an empty search result from a new account. |
| [259](src/views.js#L259) | Show the signed-in user's account preferences and session controls. |
| [261](src/views.js#L261) | Read this owner's stored session count from the column aliased as n. |
| [263](src/views.js#L263) | Use independent forms so each button submits just its own action. |
| [264](src/views.js#L264) | Place the settings panels in a grid. |
| [265](src/views.js#L265) | Open the preferences panel. |
| [266](src/views.js#L266) | Name the controls. |
| [267](src/views.js#L267) | Display the account address as escaped text. |
| [268](src/views.js#L268) | Submit theme changes separately. |
| [269](src/views.js#L269) | Include the session form token. |
| [270](src/views.js#L270) | Send the opposite theme when clicked. |
| [271](src/views.js#L271) | Describe the change the button will make. |
| [274](src/views.js#L274) | Introduce session management. |
| [275](src/views.js#L275) | Display the count from SQLite. |
| [276](src/views.js#L276) | Use the account-wide sign-out endpoint. |
| [277](src/views.js#L277) | Attach the token to this separate form. |
| [278](src/views.js#L278) | Explain that every device is affected. |
| [281](src/views.js#L281) | Open the credential panel. |
| [282](src/views.js#L282) | Name the password action. |
| [283](src/views.js#L283) | Explain the length rule and sign-out consequence. |
| [284](src/views.js#L284) | Submit the change to the password route. |
| [285](src/views.js#L285) | Include the form token and current password control. |
| [286](src/views.js#L286) | Mark the replacement as a new password for autofill. |
| [287](src/views.js#L287) | Request the change. |
| [295](src/views.js#L295) | Render the activity page after the router has checked the admin role. |
| [297](src/views.js#L297) | Read authentication and account events for the administrator. |
| [299](src/views.js#L299) | Prepare a join that keeps events with no matching account. |
| [301](src/views.js#L301) | Include at most 50 recent events, using the account email when available. |
| [304](src/views.js#L304) | Collect all rows from that bounded result. |
| [306](src/views.js#L306) | Render escaped event details and UTC timestamps in a table. |
| [307](src/views.js#L307) | Open the admin list. |
| [308](src/views.js#L308) | Label the event history. |
| [309](src/views.js#L309) | Keep the table usable on small screens. |
| [310](src/views.js#L310) | Use a table to align events. |
| [311](src/views.js#L311) | Begin the column labels. |
| [312](src/views.js#L312) | Group the labels in one row. |
| [313](src/views.js#L313) | Describe the time zone. |
| [314](src/views.js#L314) | Identify the actor column. |
| [315](src/views.js#L315) | Identify the action column. |
| [318](src/views.js#L318) | Begin event records. |
| [319](src/views.js#L319) | Take the query result. |
| [320](src/views.js#L320) | Transform every event into markup. |
| [321](src/views.js#L321) | Use e for one audit event. |
| [322](src/views.js#L322) | Open the event row. |
| [323](src/views.js#L323) | Convert milliseconds into a UTC timestamp. |
| [324](src/views.js#L324) | Escape the email or use Anonymous for an unknown actor. |
| [325](src/views.js#L325) | Escape the event name before display. |
| [329](src/views.js#L329) | Combine event rows without separator text. |
| [338](src/views.js#L338) | Assemble a private page using the authenticated user and selected route. |
| [340](src/views.js#L340) | Start with links every signed-in user can see. |
| [342](src/views.js#L342) | Show the admin link only for admins. The router enforces permission separately. |
| [346](src/views.js#L346) | Choose which page fragment to put under the shared navigation. |
| [348](src/views.js#L348) | Check the admin route first. |
| [350](src/views.js#L350) | Render account activity. |
| [352](src/views.js#L352) | Otherwise check the preferences route. |
| [354](src/views.js#L354) | Render the settings forms. |
| [356](src/views.js#L356) | Fall back to the accounts view, including any transfer error. |
| [358](src/views.js#L358) | Wrap the selected fragment in the standard document. |
| [360](src/views.js#L360) | Use the current navigation label for the title. |
| [362](src/views.js#L362) | Render the shared header, sign-out form and selected content. |
| [363](src/views.js#L363) | Begin the shared signed-in header. |
| [364](src/views.js#L364) | Reuse the mountain mark. |
| [365](src/views.js#L365) | Group the page links. |
| [366](src/views.js#L366) | Read route and label pairs. |
| [367](src/views.js#L367) | Turn each pair into a link. |
| [368](src/views.js#L368) | Unpack the URL and its display name. |
| [369](src/views.js#L369) | Identify the current page for styling and assistive technology. |
| [372](src/views.js#L372) | Combine links into one navigation fragment. |
| [374](src/views.js#L374) | Submit logout through POST. |
| [375](src/views.js#L375) | Bind the sign-out request to this session. |
| [376](src/views.js#L376) | End this browser's session. |
| [379](src/views.js#L379) | Begin the selected private page. |
| [380](src/views.js#L380) | Remind users that balances are simulated. |
| [381](src/views.js#L381) | Use the current route's label as the page heading. |
| [382](src/views.js#L382) | Insert the selected page fragment. |
| [383](src/views.js#L383) | Keep the demo disclaimer visible. |
| [387](src/views.js#L387) | Apply this user's stored theme to the document. |

## README.md

| Source line | What it does |
| --- | --- |
| [1](README.md#L1) | Start with the README to run the demo. |
| [3](README.md#L3) | The browser submits requests, Node runs the logic and SQLite persists it. |
| [4](README.md#L4) | Use made-up accounts because this is a learning exercise. |
| [6](README.md#L6) | These steps run the application locally. |
| [8](README.md#L8) | The example file gives you explicit values to review before starting. |
| [10](README.md#L10) | The double dash forwards the email argument to the admin script. |
| [11](README.md#L11) | The generated password appears in your terminal. |
| [12](README.md#L12) | The address points to the loopback network interface. |
| [13](README.md#L13) | The account survives a restart. |
| [15](README.md#L15) | Use these amounts as a manual check. |
| [17](README.md#L17) | Move 2550 cents from one account to the other. |
| [18](README.md#L18) | After the redirect, refresh fetches the dashboard again. |
| [19](README.md#L19) | Both accounts share a fixed total. |
| [21](README.md#L21) | The test runner uses temporary files separate from the demo database. |
| [23](README.md#L23) | Pick a reading path. |
| [25](README.md#L25) | Follow the transfer flow first. |
| [26](README.md#L26) | Read about the checks surrounding it next. |
| [28](README.md#L28) | The database file contains private local state. |
| [29](README.md#L29) | Choose true or false explicitly. The sample uses false. |
| [30](README.md#L30) | The server reads these values at startup. |
| [31](README.md#L31) | Switching the folder back restores access to the previous file. |

## ARCHITECTURE.md

| Source line | What it does |
| --- | --- |
| [1](ARCHITECTURE.md#L1) | Trace one action from the browser through the application. |
| [3](ARCHITECTURE.md#L3) | The server and database share a machine. Follow the link to see startup. |
| [4](ARCHITECTURE.md#L4) | Startup happens once, while the handler runs for each request. |
| [6](ARCHITECTURE.md#L6) | GET asks for a page. |
| [7](ARCHITECTURE.md#L7) | The session determines whose balances appear. |
| [8](ARCHITECTURE.md#L8) | Only the history display has this limit. |
| [9](ARCHITECTURE.md#L9) | POST submits the form fields. |
| [10](ARCHITECTURE.md#L10) | The account ID comes from trusted session state. |
| [11](ARCHITECTURE.md#L11) | Storing cents makes the arithmetic exact. |
| [12](ARCHITECTURE.md#L12) | The transaction keeps the balance check and insert together. |
| [13](ARCHITECTURE.md#L13) | The same request ID cannot move money twice. |
| [14](ARCHITECTURE.md#L14) | A redirect triggers a new GET. |
| [15](ARCHITECTURE.md#L15) | A failed transfer keeps the user on the form. |
| [17](ARCHITECTURE.md#L17) | Work through the arithmetic below. |
| [19](ARCHITECTURE.md#L19) | Existing tables survive subsequent startups. |
| [20](ARCHITECTURE.md#L20) | The sign of the amount records its direction. |
| [21](ARCHITECTURE.md#L21) | Equal positive and negative entries cancel. |
| [23](ARCHITECTURE.md#L23) | Use the GET form to filter by source account. |
| [24](ARCHITECTURE.md#L24) | The server filters the latest 20 entries before sending the page. |

## SECURITY.md

| Source line | What it does |
| --- | --- |
| [1](SECURITY.md#L1) | Use the exercises to connect each check with its purpose. |
| [3](SECURITY.md#L3) | Keep this local demonstration isolated. |
| [4](SECURITY.md#L4) | Use invented credentials for the sample. |
| [6](SECURITY.md#L6) | The tests show both allowed and rejected behavior. |
| [8](SECURITY.md#L8) | Authentication establishes which account signed in. |
| [9](SECURITY.md#L9) | Revoking the database sessions invalidates the old cookies. |
| [10](SECURITY.md#L10) | Authorization decides what the identified user may see. |
| [11](SECURITY.md#L11) | Access to audit events is separate from access to another account's history. |
| [12](SECURITY.md#L12) | The token binds a submission to the current browser session. |
| [13](SECURITY.md#L13) | The server independently validates the fields. |
| [14](SECURITY.md#L14) | Routes decide which files are public. |
| [15](SECURITY.md#L15) | The server source has no public route. |
| [17](SECURITY.md#L17) | Avoid committing real settings or local data. |
