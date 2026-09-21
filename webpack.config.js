const path = require('path');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const webpack = require('webpack');

const pkg = require('./package.json');

const banner = `${pkg.name} v${pkg.version} | MIT License | https://github.com/a-hakim/senangwebs-animations`;

const commonOutput = {
  path: path.resolve(__dirname, 'dist'),
  library: {
    name: 'SWA',
    type: 'umd',
  },
  globalObject: 'this',
};

// Shared module rules
const moduleRules = {
  rules: [
    {
      test: /\.js$/,
      exclude: /node_modules/,
      use: {
        loader: 'babel-loader'
      }
    },
    {
      test: /\.css$/,
      use: [MiniCssExtractPlugin.loader, 'css-loader']
    }
  ]
};

module.exports = [
  // Development (non-minified) build
  {
    entry: {
      swa: ['./src/css/swa.css', './src/js/swa.js']
    },
    output: {
      ...commonOutput,
      filename: 'swa.js',
      devtoolModuleFilenameTemplate: '../[resource-path]'
    },
    devtool: 'source-map',
    mode: 'development',
    module: moduleRules,
    plugins: [
      new MiniCssExtractPlugin({ filename: 'swa.css' }),
      new webpack.BannerPlugin(banner)
    ]
  },
  // Production (minified) build
  {
    entry: {
      swa: ['./src/css/swa.css', './src/js/swa.js']
    },
    output: {
      ...commonOutput,
      filename: 'swa.min.js',
      devtoolModuleFilenameTemplate: '../[resource-path]'
    },
    devtool: 'source-map',
    mode: 'production',
    module: moduleRules,
    plugins: [
      new MiniCssExtractPlugin({ filename: 'swa.min.css' }),
      new webpack.BannerPlugin(banner)
    ],
    optimization: {
      minimize: true,
      minimizer: [
        new TerserPlugin(),
        new CssMinimizerPlugin()
      ]
    }
  }
];
