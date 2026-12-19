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
| [69](src/views.js#L69) | Run the browser script after parsing. |
| [70](src/views.js#L70) | Begin the visible content. |
| [71](src/views.js#L71) | Insert the HTML assembled by the renderer. |
| [78](src/views.js#L78) | Render the public form using flags for sign-up and the optional error message. |
| [80](src/views.js#L80) | Use the same wording for the heading and submit button. |
| [82](src/views.js#L82) | Pass the title and form markup to the document wrapper. |
| [84](src/views.js#L84) | Supply the browser tab title. |
| [86](src/views.js#L86) | The left panel explains the demo and the right panel contains the form. |
| [87](src/views.js#L87) | Start the two-panel entry layout. |
| [88](src/views.js#L88) | Open the introductory panel. |
| [89](src/views.js#L89) | Insert the shared logo. |
| [90](src/views.js#L90) | Group the headline with its explanation. |
| [91](src/views.js#L91) | Identify the demo. |
| [92](src/views.js#L92) | Start the main heading. |
| [93](src/views.js#L93) | Display its first word. |
| [94](src/views.js#L94) | Force a line break. |
| [95](src/views.js#L95) | Finish the heading text. |
| [97](src/views.js#L97) | Explain that the funds are simulated. |
| [99](src/views.js#L99) | Keep spacing around the slash. |
| [101](src/views.js#L101) | Start the form panel. |
| [102](src/views.js#L102) | Choose the POST destination according to the current mode. |
| [103](src/views.js#L103) | Label the demo. |
| [104](src/views.js#L104) | Display the mode as a heading. |
| [105](src/views.js#L105) | Check for a server message. |
| [106](src/views.js#L106) | Build the warning fragment only if needed. |
| [107](src/views.js#L107) | Escape the message and announce it as an alert. |
| [109](src/views.js#L109) | Otherwise insert no warning. |
| [110](src/views.js#L110) | Attach the guest form token. |
| [111](src/views.js#L111) | Associate the caption and field. |
| [112](src/views.js#L112) | Show the requested information. |
| [113](src/views.js#L113) | Begin the email input. |
| [114](src/views.js#L114) | Require an entry. |
| [115](src/views.js#L115) | Enable basic browser email checks. |
| [116](src/views.js#L116) | Tell password managers the email identifies the account. |
| [117](src/views.js#L117) | Send the value as form.email. |
| [118](src/views.js#L118) | Match the server email length limit. |
| [121](src/views.js#L121) | Choose a password manager hint for sign-in or registration. |
| [122](src/views.js#L122) | Show length guidance when creating a password. |
| [123](src/views.js#L123) | Submit the form using its current title. |
| [124](src/views.js#L124) | Check whether registration is enabled. |
| [125](src/views.js#L125) | If enabled, offer a link between the two modes. |
| [126](src/views.js#L126) | Give the link its own paragraph. |
| [127](src/views.js#L127) | Point to the other public form. |
| [128](src/views.js#L128) | Choose the appropriate link label. |
| [132](src/views.js#L132) | Leave the switch out when registration is disabled. |
| [141](src/views.js#L141) | Create one reusable formatter for US dollar amounts. |
| [143](src/views.js#L143) | Convert integer cents to dollars only for display. |
| [146](src/views.js#L146) | Build the accounts screen from the signed-in account and any validation error. |
| [148](src/views.js#L148) | Ask the banking module for both balances. |
| [150](src/views.js#L150) | Query history separately so the display limit never affects balance calculations. |
| [152](src/views.js#L152) | Select only the two fields displayed, newest 20 entries first. |
| [154](src/views.js#L154) | Bind the authenticated owner and return every matching row up to that limit. |
| [156](src/views.js#L156) | Render the summary, movement form and filterable history together. |
| [157](src/views.js#L157) | Group the three account cards. |
| [158](src/views.js#L158) | Open the first panel. |
| [159](src/views.js#L159) | Label the source balance. |
| [160](src/views.js#L160) | Format checking for display. |
| [162](src/views.js#L162) | Open the second panel. |
| [163](src/views.js#L163) | Name the savings balance. |
| [164](src/views.js#L164) | Format savings for display. |
| [166](src/views.js#L166) | Highlight the total card. |
| [167](src/views.js#L167) | Name the combined amount. |
| [168](src/views.js#L168) | Add the two integer balances before formatting. |
| [171](src/views.js#L171) | Open the money movement section. |
| [172](src/views.js#L172) | Name the action. |
| [173](src/views.js#L173) | Check for a transfer validation error. |
| [174](src/views.js#L174) | Render a message only after a rejected request. |
| [175](src/views.js#L175) | Escape and announce the reason. |
| [177](src/views.js#L177) | Otherwise omit the message. |
| [178](src/views.js#L178) | Send the fields to the banking route. |
| [179](src/views.js#L179) | Include the session-specific form token. |
| [180](src/views.js#L180) | Give this form its own random ID so a retry cannot create a second transfer. |
| [181](src/views.js#L181) | Associate the dropdown with a caption. |
| [182](src/views.js#L182) | Explain what the user chooses. |
| [183](src/views.js#L183) | Send the selected source as form.from. |
| [184](src/views.js#L184) | Use checking as the default source. |
| [185](src/views.js#L185) | Offer the reverse direction. |
| [188](src/views.js#L188) | Label the amount field. |
| [189](src/views.js#L189) | Specify the currency. |
| [190](src/views.js#L190) | Suggest a decimal keyboard while leaving exact validation to the server. |
| [192](src/views.js#L192) | Submit the transfer. |
| [195](src/views.js#L195) | Begin the history panel. |
| [196](src/views.js#L196) | Place the heading beside the search box. |
| [197](src/views.js#L197) | Name the list. |
| [198](src/views.js#L198) | Start the filter control. |
| [199](src/views.js#L199) | Supply a screen reader label. |
| [200](src/views.js#L200) | Allow ui.js to find the search input. |
| [201](src/views.js#L201) | Suggest searching by direction. |
| [202](src/views.js#L202) | Keep the filter hidden until the browser script has rows to search. |
| [205](src/views.js#L205) | Check whether the query returned any transfers. |
| [206](src/views.js#L206) | Build the table only if there are rows. |
| [207](src/views.js#L207) | Let wide tables scroll horizontally. |
| [208](src/views.js#L208) | Represent history as tabular data. |
| [209](src/views.js#L209) | Separate headings from the data rows. |
| [210](src/views.js#L210) | Open the header row. |
| [211](src/views.js#L211) | Name the source and destination column. |
| [212](src/views.js#L212) | Specify the time zone. |
| [213](src/views.js#L213) | Name the value column. |
| [216](src/views.js#L216) | Start the rows searched by ui.js. |
| [217](src/views.js#L217) | Read the current user's recent transfers. |
| [218](src/views.js#L218) | Transform each database row into HTML. |
| [219](src/views.js#L219) | Use r for the current transfer. |
| [220](src/views.js#L220) | Open one record. |
| [221](src/views.js#L221) | Choose the arrow direction from the sign. |
| [222](src/views.js#L222) | Start the timestamp cell. |
| [223](src/views.js#L223) | Format the stored milliseconds in UTC to minute precision. |
| [225](src/views.js#L225) | Display magnitude because the direction is already visible. |
| [229](src/views.js#L229) | Concatenate the generated rows without commas. |
| [234](src/views.js#L234) | Skip the table if the account has no history. |
| [235](src/views.js#L235) | Give ui.js a message it can reveal when filtering hides all rows. |
| [236](src/views.js#L236) | Distinguish an empty search from a new account. |
| [243](src/views.js#L243) | Show the signed-in user's account preferences and session controls. |
| [245](src/views.js#L245) | Read this owner's stored session count from the column aliased as n. |
| [247](src/views.js#L247) | Use independent forms so each button submits just its own action. |
| [248](src/views.js#L248) | Place the settings panels in a grid. |
| [249](src/views.js#L249) | Open the preferences panel. |
| [250](src/views.js#L250) | Name the controls. |
| [251](src/views.js#L251) | Display the account address as escaped text. |
| [252](src/views.js#L252) | Submit theme changes separately. |
| [253](src/views.js#L253) | Include the session form token. |
| [254](src/views.js#L254) | Send the opposite theme when clicked. |
| [255](src/views.js#L255) | Describe the change the button will make. |
| [258](src/views.js#L258) | Introduce session management. |
| [259](src/views.js#L259) | Display the count from SQLite. |
| [260](src/views.js#L260) | Use the account-wide sign-out endpoint. |
| [261](src/views.js#L261) | Attach the token to this separate form. |
| [262](src/views.js#L262) | Explain that every device is affected. |
| [265](src/views.js#L265) | Open the credential panel. |
| [266](src/views.js#L266) | Name the password action. |
| [267](src/views.js#L267) | Explain the length rule and sign-out consequence. |
| [268](src/views.js#L268) | Submit the change to the password route. |
| [269](src/views.js#L269) | Include the form token and current password control. |
| [270](src/views.js#L270) | Mark the replacement as a new password for autofill. |
| [271](src/views.js#L271) | Request the change. |
| [279](src/views.js#L279) | Render the activity page after the router has checked the admin role. |
| [281](src/views.js#L281) | Read authentication and account events for the administrator. |
| [283](src/views.js#L283) | Prepare a join that keeps events with no matching account. |
| [285](src/views.js#L285) | Include at most 50 recent events, using the account email when available. |
| [288](src/views.js#L288) | Collect all rows from that bounded result. |
| [290](src/views.js#L290) | Render escaped event details and UTC timestamps in a table. |
| [291](src/views.js#L291) | Open the admin list. |
| [292](src/views.js#L292) | Label the event history. |
| [293](src/views.js#L293) | Keep the table usable on small screens. |
| [294](src/views.js#L294) | Use a table to align events. |
| [295](src/views.js#L295) | Begin the column labels. |
| [296](src/views.js#L296) | Group the labels in one row. |
| [297](src/views.js#L297) | Describe the time zone. |
| [298](src/views.js#L298) | Identify the actor column. |
| [299](src/views.js#L299) | Identify the action column. |
| [302](src/views.js#L302) | Begin event records. |
| [303](src/views.js#L303) | Take the query result. |
| [304](src/views.js#L304) | Transform every event into markup. |
| [305](src/views.js#L305) | Use e for one audit event. |
| [306](src/views.js#L306) | Open the event row. |
| [307](src/views.js#L307) | Convert milliseconds into a UTC timestamp. |
| [308](src/views.js#L308) | Escape the email or use Anonymous for an unknown actor. |
| [309](src/views.js#L309) | Escape the event name before display. |
| [313](src/views.js#L313) | Combine event rows without separator text. |
| [322](src/views.js#L322) | Assemble a private page using the authenticated user and selected route. |
| [324](src/views.js#L324) | Start with links every signed-in user can see. |
| [326](src/views.js#L326) | Show the admin link only for admins. The router enforces permission separately. |
| [328](src/views.js#L328) | Choose which page fragment to put under the shared navigation. |
| [330](src/views.js#L330) | Check the admin route first. |
| [332](src/views.js#L332) | Render account activity. |
| [334](src/views.js#L334) | Otherwise check the preferences route. |
| [336](src/views.js#L336) | Render the settings forms. |
| [338](src/views.js#L338) | Fall back to the accounts view, including any transfer error. |
| [340](src/views.js#L340) | Wrap the selected fragment in the standard document. |
| [342](src/views.js#L342) | Use the current navigation label for the title. |
| [344](src/views.js#L344) | Render the shared header, sign-out form and selected content. |
| [345](src/views.js#L345) | Begin the shared signed-in header. |
| [346](src/views.js#L346) | Reuse the mountain mark. |
| [347](src/views.js#L347) | Group the page links. |
| [348](src/views.js#L348) | Read route and label pairs. |
| [349](src/views.js#L349) | Turn each pair into a link. |
| [350](src/views.js#L350) | Unpack the URL and its display name. |
| [351](src/views.js#L351) | Identify the current page for styling and assistive technology. |
| [354](src/views.js#L354) | Combine links into one navigation fragment. |
| [356](src/views.js#L356) | Submit logout through POST. |
| [357](src/views.js#L357) | Bind the sign-out request to this session. |
| [358](src/views.js#L358) | End this browser's session. |
| [361](src/views.js#L361) | Begin the selected private page. |
| [362](src/views.js#L362) | Remind users that balances are simulated. |
| [363](src/views.js#L363) | Use the current route's label as the page heading. |
| [364](src/views.js#L364) | Insert the selected page fragment. |
| [365](src/views.js#L365) | Keep the demo disclaimer visible. |
| [369](src/views.js#L369) | Apply this user's stored theme to the document. |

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
| [23](ARCHITECTURE.md#L23) | Try a transfer with scripting off. |
| [24](ARCHITECTURE.md#L24) | Searching existing rows is a browser convenience. |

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
