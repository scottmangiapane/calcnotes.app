# CalcNotes

Most desktop calculator apps are designed to mimic physical calculators, with large clickable buttons and little to no keyboard input. And although this design works well on a physical device that you hold in your hand, it's clunky and inefficient for a desktop app. CalcNotes has an interface made for desktop computing and also provides advanced features like variables and functions.

![demo](/screenshots/demo.png)

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

### `npm run preview`

Serves the production build locally so you can check it before deploying.

### `npm run deploy`

Publishes the app to GitHub pages.\
The URL to publish to is defined in the `package.json` as "homepage".

## Learn More

All calculations are performed by [math.js](https://mathjs.org/). The syntax highlighting is performed by [Prism](https://prismjs.com/), using a custom math.js grammar defined in `src/prism-mathjs.js`.

The app is built with [React](https://react.dev/) and [Vite](https://vite.dev/).
