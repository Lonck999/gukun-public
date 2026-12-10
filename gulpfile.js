const gulp = require("gulp");
const del = require("del");
const autoprefixer = require("autoprefixer");
const gulpLoadPlugins = require("gulp-load-plugins");
const $ = gulpLoadPlugins();
const sass = require("gulp-sass")(require("sass"));
const browserSync = require("browser-sync").create();
const sitemap = require("gulp-sitemap");
const fs = require("fs");
const path = require("path");

const minimist = require("minimist");
const envOptions = {
  string: "env",
  default: {
    env: "develop",
  },
};
var options = minimist(process.argv.slice(2), envOptions);
// console.log(options)
var envIsPro = options.env === "production" || options.env === "pro";

//clean
function clean() {
  return del("./public");
}
exports.clean = clean;

//pug
function gulpPug() {
  return (
    gulp
      .src(["./source/*.pug", "!./source/layout.pug"])
      // .pipe(
      //   $.data(function () {
      //     var menuData = require("./source/data/menu.json");
      //     var source = {
      //       'menuData': menuData,
      //     };
      //     return source;
      //   })
      // )
      .pipe(
        $.pug({
          // Your options in here.
          pretty: true,
        })
      )
      .pipe(gulp.dest("./public"))
      .pipe(browserSync.stream())
  );
}
exports.gulpPug = gulpPug;

//sass
function gulpSass() {
  const processors = [autoprefixer()];
  return gulp
    .src("./source/assets/scss/**/*.scss")
    .pipe($.sourcemaps.init())
    .pipe(
      $.if(
        envIsPro,
        sass({
          includePaths: [
            "./node_modules/vegas/src/sass",
            "./source/assets/vendor",
          ],
          outputStyle: "compressed",
        }).on("error", sass.logError)
      )
    )
    .pipe(
      $.if(
        !envIsPro,
        sass({
          includePaths: [
            "./node_modules/vegas/src/sass",
            "./source/assets/vendor",
          ],
        }).on("error", sass.logError)
      )
    )
    .pipe($.postcss(processors))
    .pipe($.sourcemaps.write("."))
    .pipe(gulp.dest("./public/css"))
    .pipe(browserSync.stream());
}
exports.gulpSass = gulpSass;

//vendor.js
function vendorJS() {
  return gulp
    .src(["./node_modules/jquery/dist/jquery.min.js"])
    .pipe($.concat("vendor.js"))
    .pipe(gulp.dest("./public/javascripts"));
}
exports.vendorJS = vendorJS;

//copyImgs
function copyImgs() {
  return gulp
    .src(["./source/assets/imgs/**/*"])
    .pipe($.imagemin())
    .pipe(gulp.dest("./public/images"));
}
exports.copyImgs = copyImgs;

//js
function gulpConcatJS() {
  return gulp
    .src("./source/assets/javascripts/**/*.js")
    .pipe($.sourcemaps.init())
    .pipe(
      $.babel({
        presets: ["@babel/env"],
      })
    )
    .pipe($.if(envIsPro, $.uglify()))
    .pipe($.sourcemaps.write("."))
    .pipe(gulp.dest("./public/javascripts"))
    .pipe(browserSync.stream());
}
exports.gulpConcatJS = gulpConcatJS;

function otherJS() {
  return gulp
    .src("./source/assets/javascripts/other/*.js")
    .pipe($.sourcemaps.write("."))
    .pipe(gulp.dest("./public/javascripts/other"));
}

exports.otherJS = otherJS;

//browser-sync
function browser() {
  browserSync.init({
    server: {
      baseDir: "./public",
    },
  });
}
exports.browser = browser;

//copyFiles
function copyFiles() {
  return gulp
    .src(["./source/assets/files/**/*"])
    .pipe(gulp.dest("./public/files"));
}
exports.copyFiles = copyFiles;

// videos
function copyVideos() {
  return gulp
    .src(["./source/assets/videos/**/*"])
    .pipe(gulp.dest("./public/videos"));
}
exports.copyVideos = copyVideos;

// sitemap.xml
function buildSitemap() {
  return gulp
    .src(["./public/**/*.html", "!./public/**/404.html"], { read: false })
    .pipe(
      sitemap({
        siteUrl: "https://api.example.com/", // 改成正式網域
      })
    )
    .pipe(gulp.dest("./public"));
}
exports.buildSitemap = buildSitemap;

// robots.txt
function buildRobots(done) {
  const content = `
User-agent: *
Allow: /

Sitemap: https://api.example.com/sitemap.xml
`.trim();

  fs.writeFileSync(
    path.join(__dirname, "public", "robots.txt"),
    content,
    "utf8"
  );

  done();
}
exports.buildRobots = buildRobots;

//watch
function watch() {
  gulp.watch(["./source/**/*.pug"], gulpPug);
  gulp.watch(["./source/assets/scss/all.scss"], gulpSass);
  gulp.watch(["./source/assets/scss/Sale.scss"], gulpSass);
  gulp.watch(["./source/assets/javascripts/**/*.js"], gulpConcatJS);
}
exports.watch = watch;

//deploy
function deploy() {
  return gulp.src("./public/**/*").pipe($.ghPages());
}
exports.deploy = deploy;

//default
exports.default = gulp.series(
  clean,
  gulp.parallel(
    gulpPug,
    gulpSass,
    gulpConcatJS,
    vendorJS,
    copyImgs,
    otherJS,
    copyFiles,
    copyVideos    
  ),
  gulp.parallel(buildSitemap,
    buildRobots),
  function (done) {
    browserSync.init({
      server: {
        index: "index.html",
        baseDir: "./public",
      },
    });
    gulp.watch(["./source/**/*.pug", "./source/**/*.json"], gulpPug);
    gulp.watch(["./source/assets/scss/**/*.scss"], gulpSass);
    gulp.watch(["./source/assets/javascripts/**/*.js"], gulpConcatJS);
    gulp.watch(["./source/assets/videos/**/*"], copyVideos);
    done();
  }
);
