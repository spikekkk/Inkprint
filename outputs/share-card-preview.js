(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // node_modules/qrcode-generator/qrcode.js
  var require_qrcode = __commonJS({
    "node_modules/qrcode-generator/qrcode.js"(exports, module) {
      var qrcode2 = (function() {
        var qrcode3 = function(typeNumber, errorCorrectionLevel) {
          var PAD0 = 236;
          var PAD1 = 17;
          var _typeNumber = typeNumber;
          var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
          var _modules = null;
          var _moduleCount = 0;
          var _dataCache = null;
          var _dataList = [];
          var _this = {};
          var makeImpl = function(test, maskPattern) {
            _moduleCount = _typeNumber * 4 + 17;
            _modules = (function(moduleCount) {
              var modules = new Array(moduleCount);
              for (var row = 0; row < moduleCount; row += 1) {
                modules[row] = new Array(moduleCount);
                for (var col = 0; col < moduleCount; col += 1) {
                  modules[row][col] = null;
                }
              }
              return modules;
            })(_moduleCount);
            setupPositionProbePattern(0, 0);
            setupPositionProbePattern(_moduleCount - 7, 0);
            setupPositionProbePattern(0, _moduleCount - 7);
            setupPositionAdjustPattern();
            setupTimingPattern();
            setupTypeInfo(test, maskPattern);
            if (_typeNumber >= 7) {
              setupTypeNumber(test);
            }
            if (_dataCache == null) {
              _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
            }
            mapData(_dataCache, maskPattern);
          };
          var setupPositionProbePattern = function(row, col) {
            for (var r = -1; r <= 7; r += 1) {
              if (row + r <= -1 || _moduleCount <= row + r) continue;
              for (var c = -1; c <= 7; c += 1) {
                if (col + c <= -1 || _moduleCount <= col + c) continue;
                if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) {
                  _modules[row + r][col + c] = true;
                } else {
                  _modules[row + r][col + c] = false;
                }
              }
            }
          };
          var getBestMaskPattern = function() {
            var minLostPoint = 0;
            var pattern = 0;
            for (var i = 0; i < 8; i += 1) {
              makeImpl(true, i);
              var lostPoint = QRUtil.getLostPoint(_this);
              if (i == 0 || minLostPoint > lostPoint) {
                minLostPoint = lostPoint;
                pattern = i;
              }
            }
            return pattern;
          };
          var setupTimingPattern = function() {
            for (var r = 8; r < _moduleCount - 8; r += 1) {
              if (_modules[r][6] != null) {
                continue;
              }
              _modules[r][6] = r % 2 == 0;
            }
            for (var c = 8; c < _moduleCount - 8; c += 1) {
              if (_modules[6][c] != null) {
                continue;
              }
              _modules[6][c] = c % 2 == 0;
            }
          };
          var setupPositionAdjustPattern = function() {
            var pos = QRUtil.getPatternPosition(_typeNumber);
            for (var i = 0; i < pos.length; i += 1) {
              for (var j = 0; j < pos.length; j += 1) {
                var row = pos[i];
                var col = pos[j];
                if (_modules[row][col] != null) {
                  continue;
                }
                for (var r = -2; r <= 2; r += 1) {
                  for (var c = -2; c <= 2; c += 1) {
                    if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) {
                      _modules[row + r][col + c] = true;
                    } else {
                      _modules[row + r][col + c] = false;
                    }
                  }
                }
              }
            }
          };
          var setupTypeNumber = function(test) {
            var bits = QRUtil.getBCHTypeNumber(_typeNumber);
            for (var i = 0; i < 18; i += 1) {
              var mod = !test && (bits >> i & 1) == 1;
              _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
            }
            for (var i = 0; i < 18; i += 1) {
              var mod = !test && (bits >> i & 1) == 1;
              _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
            }
          };
          var setupTypeInfo = function(test, maskPattern) {
            var data = _errorCorrectionLevel << 3 | maskPattern;
            var bits = QRUtil.getBCHTypeInfo(data);
            for (var i = 0; i < 15; i += 1) {
              var mod = !test && (bits >> i & 1) == 1;
              if (i < 6) {
                _modules[i][8] = mod;
              } else if (i < 8) {
                _modules[i + 1][8] = mod;
              } else {
                _modules[_moduleCount - 15 + i][8] = mod;
              }
            }
            for (var i = 0; i < 15; i += 1) {
              var mod = !test && (bits >> i & 1) == 1;
              if (i < 8) {
                _modules[8][_moduleCount - i - 1] = mod;
              } else if (i < 9) {
                _modules[8][15 - i - 1 + 1] = mod;
              } else {
                _modules[8][15 - i - 1] = mod;
              }
            }
            _modules[_moduleCount - 8][8] = !test;
          };
          var mapData = function(data, maskPattern) {
            var inc = -1;
            var row = _moduleCount - 1;
            var bitIndex = 7;
            var byteIndex = 0;
            var maskFunc = QRUtil.getMaskFunction(maskPattern);
            for (var col = _moduleCount - 1; col > 0; col -= 2) {
              if (col == 6) col -= 1;
              while (true) {
                for (var c = 0; c < 2; c += 1) {
                  if (_modules[row][col - c] == null) {
                    var dark = false;
                    if (byteIndex < data.length) {
                      dark = (data[byteIndex] >>> bitIndex & 1) == 1;
                    }
                    var mask = maskFunc(row, col - c);
                    if (mask) {
                      dark = !dark;
                    }
                    _modules[row][col - c] = dark;
                    bitIndex -= 1;
                    if (bitIndex == -1) {
                      byteIndex += 1;
                      bitIndex = 7;
                    }
                  }
                }
                row += inc;
                if (row < 0 || _moduleCount <= row) {
                  row -= inc;
                  inc = -inc;
                  break;
                }
              }
            }
          };
          var createBytes = function(buffer, rsBlocks) {
            var offset = 0;
            var maxDcCount = 0;
            var maxEcCount = 0;
            var dcdata = new Array(rsBlocks.length);
            var ecdata = new Array(rsBlocks.length);
            for (var r = 0; r < rsBlocks.length; r += 1) {
              var dcCount = rsBlocks[r].dataCount;
              var ecCount = rsBlocks[r].totalCount - dcCount;
              maxDcCount = Math.max(maxDcCount, dcCount);
              maxEcCount = Math.max(maxEcCount, ecCount);
              dcdata[r] = new Array(dcCount);
              for (var i = 0; i < dcdata[r].length; i += 1) {
                dcdata[r][i] = 255 & buffer.getBuffer()[i + offset];
              }
              offset += dcCount;
              var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
              var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);
              var modPoly = rawPoly.mod(rsPoly);
              ecdata[r] = new Array(rsPoly.getLength() - 1);
              for (var i = 0; i < ecdata[r].length; i += 1) {
                var modIndex = i + modPoly.getLength() - ecdata[r].length;
                ecdata[r][i] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
              }
            }
            var totalCodeCount = 0;
            for (var i = 0; i < rsBlocks.length; i += 1) {
              totalCodeCount += rsBlocks[i].totalCount;
            }
            var data = new Array(totalCodeCount);
            var index = 0;
            for (var i = 0; i < maxDcCount; i += 1) {
              for (var r = 0; r < rsBlocks.length; r += 1) {
                if (i < dcdata[r].length) {
                  data[index] = dcdata[r][i];
                  index += 1;
                }
              }
            }
            for (var i = 0; i < maxEcCount; i += 1) {
              for (var r = 0; r < rsBlocks.length; r += 1) {
                if (i < ecdata[r].length) {
                  data[index] = ecdata[r][i];
                  index += 1;
                }
              }
            }
            return data;
          };
          var createData = function(typeNumber2, errorCorrectionLevel2, dataList) {
            var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, errorCorrectionLevel2);
            var buffer = qrBitBuffer();
            for (var i = 0; i < dataList.length; i += 1) {
              var data = dataList[i];
              buffer.put(data.getMode(), 4);
              buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
              data.write(buffer);
            }
            var totalDataCount = 0;
            for (var i = 0; i < rsBlocks.length; i += 1) {
              totalDataCount += rsBlocks[i].dataCount;
            }
            if (buffer.getLengthInBits() > totalDataCount * 8) {
              throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
            }
            if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
              buffer.put(0, 4);
            }
            while (buffer.getLengthInBits() % 8 != 0) {
              buffer.putBit(false);
            }
            while (true) {
              if (buffer.getLengthInBits() >= totalDataCount * 8) {
                break;
              }
              buffer.put(PAD0, 8);
              if (buffer.getLengthInBits() >= totalDataCount * 8) {
                break;
              }
              buffer.put(PAD1, 8);
            }
            return createBytes(buffer, rsBlocks);
          };
          _this.addData = function(data, mode) {
            mode = mode || "Byte";
            var newData = null;
            switch (mode) {
              case "Numeric":
                newData = qrNumber(data);
                break;
              case "Alphanumeric":
                newData = qrAlphaNum(data);
                break;
              case "Byte":
                newData = qr8BitByte(data);
                break;
              case "Kanji":
                newData = qrKanji(data);
                break;
              default:
                throw "mode:" + mode;
            }
            _dataList.push(newData);
            _dataCache = null;
          };
          _this.isDark = function(row, col) {
            if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
              throw row + "," + col;
            }
            return _modules[row][col];
          };
          _this.getModuleCount = function() {
            return _moduleCount;
          };
          _this.make = function() {
            if (_typeNumber < 1) {
              var typeNumber2 = 1;
              for (; typeNumber2 < 40; typeNumber2++) {
                var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, _errorCorrectionLevel);
                var buffer = qrBitBuffer();
                for (var i = 0; i < _dataList.length; i++) {
                  var data = _dataList[i];
                  buffer.put(data.getMode(), 4);
                  buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
                  data.write(buffer);
                }
                var totalDataCount = 0;
                for (var i = 0; i < rsBlocks.length; i++) {
                  totalDataCount += rsBlocks[i].dataCount;
                }
                if (buffer.getLengthInBits() <= totalDataCount * 8) {
                  break;
                }
              }
              _typeNumber = typeNumber2;
            }
            makeImpl(false, getBestMaskPattern());
          };
          _this.createTableTag = function(cellSize, margin) {
            cellSize = cellSize || 2;
            margin = typeof margin == "undefined" ? cellSize * 4 : margin;
            var qrHtml = "";
            qrHtml += '<table style="';
            qrHtml += " border-width: 0px; border-style: none;";
            qrHtml += " border-collapse: collapse;";
            qrHtml += " padding: 0px; margin: " + margin + "px;";
            qrHtml += '">';
            qrHtml += "<tbody>";
            for (var r = 0; r < _this.getModuleCount(); r += 1) {
              qrHtml += "<tr>";
              for (var c = 0; c < _this.getModuleCount(); c += 1) {
                qrHtml += '<td style="';
                qrHtml += " border-width: 0px; border-style: none;";
                qrHtml += " border-collapse: collapse;";
                qrHtml += " padding: 0px; margin: 0px;";
                qrHtml += " width: " + cellSize + "px;";
                qrHtml += " height: " + cellSize + "px;";
                qrHtml += " background-color: ";
                qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
                qrHtml += ";";
                qrHtml += '"/>';
              }
              qrHtml += "</tr>";
            }
            qrHtml += "</tbody>";
            qrHtml += "</table>";
            return qrHtml;
          };
          _this.createSvgTag = function(cellSize, margin, alt, title) {
            var opts = {};
            if (typeof arguments[0] == "object") {
              opts = arguments[0];
              cellSize = opts.cellSize;
              margin = opts.margin;
              alt = opts.alt;
              title = opts.title;
            }
            cellSize = cellSize || 2;
            margin = typeof margin == "undefined" ? cellSize * 4 : margin;
            alt = typeof alt === "string" ? { text: alt } : alt || {};
            alt.text = alt.text || null;
            alt.id = alt.text ? alt.id || "qrcode-description" : null;
            title = typeof title === "string" ? { text: title } : title || {};
            title.text = title.text || null;
            title.id = title.text ? title.id || "qrcode-title" : null;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var c, mc, r, mr, qrSvg = "", rect;
            rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
            qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
            qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : "";
            qrSvg += ' viewBox="0 0 ' + size + " " + size + '" ';
            qrSvg += ' preserveAspectRatio="xMinYMin meet"';
            qrSvg += title.text || alt.text ? ' role="img" aria-labelledby="' + escapeXml([title.id, alt.id].join(" ").trim()) + '"' : "";
            qrSvg += ">";
            qrSvg += title.text ? '<title id="' + escapeXml(title.id) + '">' + escapeXml(title.text) + "</title>" : "";
            qrSvg += alt.text ? '<description id="' + escapeXml(alt.id) + '">' + escapeXml(alt.text) + "</description>" : "";
            qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
            qrSvg += '<path d="';
            for (r = 0; r < _this.getModuleCount(); r += 1) {
              mr = r * cellSize + margin;
              for (c = 0; c < _this.getModuleCount(); c += 1) {
                if (_this.isDark(r, c)) {
                  mc = c * cellSize + margin;
                  qrSvg += "M" + mc + "," + mr + rect;
                }
              }
            }
            qrSvg += '" stroke="transparent" fill="black"/>';
            qrSvg += "</svg>";
            return qrSvg;
          };
          _this.createDataURL = function(cellSize, margin) {
            cellSize = cellSize || 2;
            margin = typeof margin == "undefined" ? cellSize * 4 : margin;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var min = margin;
            var max = size - margin;
            return createDataURL(size, size, function(x, y) {
              if (min <= x && x < max && min <= y && y < max) {
                var c = Math.floor((x - min) / cellSize);
                var r = Math.floor((y - min) / cellSize);
                return _this.isDark(r, c) ? 0 : 1;
              } else {
                return 1;
              }
            });
          };
          _this.createImgTag = function(cellSize, margin, alt) {
            cellSize = cellSize || 2;
            margin = typeof margin == "undefined" ? cellSize * 4 : margin;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var img = "";
            img += "<img";
            img += ' src="';
            img += _this.createDataURL(cellSize, margin);
            img += '"';
            img += ' width="';
            img += size;
            img += '"';
            img += ' height="';
            img += size;
            img += '"';
            if (alt) {
              img += ' alt="';
              img += escapeXml(alt);
              img += '"';
            }
            img += "/>";
            return img;
          };
          var escapeXml = function(s) {
            var escaped = "";
            for (var i = 0; i < s.length; i += 1) {
              var c = s.charAt(i);
              switch (c) {
                case "<":
                  escaped += "&lt;";
                  break;
                case ">":
                  escaped += "&gt;";
                  break;
                case "&":
                  escaped += "&amp;";
                  break;
                case '"':
                  escaped += "&quot;";
                  break;
                default:
                  escaped += c;
                  break;
              }
            }
            return escaped;
          };
          var _createHalfASCII = function(margin) {
            var cellSize = 1;
            margin = typeof margin == "undefined" ? cellSize * 2 : margin;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var min = margin;
            var max = size - margin;
            var y, x, r1, r2, p;
            var blocks = {
              "\u2588\u2588": "\u2588",
              "\u2588 ": "\u2580",
              " \u2588": "\u2584",
              "  ": " "
            };
            var blocksLastLineNoMargin = {
              "\u2588\u2588": "\u2580",
              "\u2588 ": "\u2580",
              " \u2588": " ",
              "  ": " "
            };
            var ascii = "";
            for (y = 0; y < size; y += 2) {
              r1 = Math.floor((y - min) / cellSize);
              r2 = Math.floor((y + 1 - min) / cellSize);
              for (x = 0; x < size; x += 1) {
                p = "\u2588";
                if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
                  p = " ";
                }
                if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
                  p += " ";
                } else {
                  p += "\u2588";
                }
                ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
              }
              ascii += "\n";
            }
            if (size % 2 && margin > 0) {
              return ascii.substring(0, ascii.length - size - 1) + Array(size + 1).join("\u2580");
            }
            return ascii.substring(0, ascii.length - 1);
          };
          _this.createASCII = function(cellSize, margin) {
            cellSize = cellSize || 1;
            if (cellSize < 2) {
              return _createHalfASCII(margin);
            }
            cellSize -= 1;
            margin = typeof margin == "undefined" ? cellSize * 2 : margin;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var min = margin;
            var max = size - margin;
            var y, x, r, p;
            var white = Array(cellSize + 1).join("\u2588\u2588");
            var black = Array(cellSize + 1).join("  ");
            var ascii = "";
            var line = "";
            for (y = 0; y < size; y += 1) {
              r = Math.floor((y - min) / cellSize);
              line = "";
              for (x = 0; x < size; x += 1) {
                p = 1;
                if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
                  p = 0;
                }
                line += p ? white : black;
              }
              for (r = 0; r < cellSize; r += 1) {
                ascii += line + "\n";
              }
            }
            return ascii.substring(0, ascii.length - 1);
          };
          _this.renderTo2dContext = function(context, cellSize) {
            cellSize = cellSize || 2;
            var length = _this.getModuleCount();
            for (var row = 0; row < length; row++) {
              for (var col = 0; col < length; col++) {
                context.fillStyle = _this.isDark(row, col) ? "black" : "white";
                context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
              }
            }
          };
          return _this;
        };
        qrcode3.stringToBytesFuncs = {
          "default": function(s) {
            var bytes = [];
            for (var i = 0; i < s.length; i += 1) {
              var c = s.charCodeAt(i);
              bytes.push(c & 255);
            }
            return bytes;
          }
        };
        qrcode3.stringToBytes = qrcode3.stringToBytesFuncs["default"];
        qrcode3.createStringToBytes = function(unicodeData, numChars) {
          var unicodeMap = (function() {
            var bin = base64DecodeInputStream(unicodeData);
            var read = function() {
              var b = bin.read();
              if (b == -1) throw "eof";
              return b;
            };
            var count = 0;
            var unicodeMap2 = {};
            while (true) {
              var b0 = bin.read();
              if (b0 == -1) break;
              var b1 = read();
              var b2 = read();
              var b3 = read();
              var k = String.fromCharCode(b0 << 8 | b1);
              var v = b2 << 8 | b3;
              unicodeMap2[k] = v;
              count += 1;
            }
            if (count != numChars) {
              throw count + " != " + numChars;
            }
            return unicodeMap2;
          })();
          var unknownChar = "?".charCodeAt(0);
          return function(s) {
            var bytes = [];
            for (var i = 0; i < s.length; i += 1) {
              var c = s.charCodeAt(i);
              if (c < 128) {
                bytes.push(c);
              } else {
                var b = unicodeMap[s.charAt(i)];
                if (typeof b == "number") {
                  if ((b & 255) == b) {
                    bytes.push(b);
                  } else {
                    bytes.push(b >>> 8);
                    bytes.push(b & 255);
                  }
                } else {
                  bytes.push(unknownChar);
                }
              }
            }
            return bytes;
          };
        };
        var QRMode = {
          MODE_NUMBER: 1 << 0,
          MODE_ALPHA_NUM: 1 << 1,
          MODE_8BIT_BYTE: 1 << 2,
          MODE_KANJI: 1 << 3
        };
        var QRErrorCorrectionLevel = {
          L: 1,
          M: 0,
          Q: 3,
          H: 2
        };
        var QRMaskPattern = {
          PATTERN000: 0,
          PATTERN001: 1,
          PATTERN010: 2,
          PATTERN011: 3,
          PATTERN100: 4,
          PATTERN101: 5,
          PATTERN110: 6,
          PATTERN111: 7
        };
        var QRUtil = (function() {
          var PATTERN_POSITION_TABLE = [
            [],
            [6, 18],
            [6, 22],
            [6, 26],
            [6, 30],
            [6, 34],
            [6, 22, 38],
            [6, 24, 42],
            [6, 26, 46],
            [6, 28, 50],
            [6, 30, 54],
            [6, 32, 58],
            [6, 34, 62],
            [6, 26, 46, 66],
            [6, 26, 48, 70],
            [6, 26, 50, 74],
            [6, 30, 54, 78],
            [6, 30, 56, 82],
            [6, 30, 58, 86],
            [6, 34, 62, 90],
            [6, 28, 50, 72, 94],
            [6, 26, 50, 74, 98],
            [6, 30, 54, 78, 102],
            [6, 28, 54, 80, 106],
            [6, 32, 58, 84, 110],
            [6, 30, 58, 86, 114],
            [6, 34, 62, 90, 118],
            [6, 26, 50, 74, 98, 122],
            [6, 30, 54, 78, 102, 126],
            [6, 26, 52, 78, 104, 130],
            [6, 30, 56, 82, 108, 134],
            [6, 34, 60, 86, 112, 138],
            [6, 30, 58, 86, 114, 142],
            [6, 34, 62, 90, 118, 146],
            [6, 30, 54, 78, 102, 126, 150],
            [6, 24, 50, 76, 102, 128, 154],
            [6, 28, 54, 80, 106, 132, 158],
            [6, 32, 58, 84, 110, 136, 162],
            [6, 26, 54, 82, 110, 138, 166],
            [6, 30, 58, 86, 114, 142, 170]
          ];
          var G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
          var G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
          var G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
          var _this = {};
          var getBCHDigit = function(data) {
            var digit = 0;
            while (data != 0) {
              digit += 1;
              data >>>= 1;
            }
            return digit;
          };
          _this.getBCHTypeInfo = function(data) {
            var d = data << 10;
            while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
              d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
            }
            return (data << 10 | d) ^ G15_MASK;
          };
          _this.getBCHTypeNumber = function(data) {
            var d = data << 12;
            while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
              d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
            }
            return data << 12 | d;
          };
          _this.getPatternPosition = function(typeNumber) {
            return PATTERN_POSITION_TABLE[typeNumber - 1];
          };
          _this.getMaskFunction = function(maskPattern) {
            switch (maskPattern) {
              case QRMaskPattern.PATTERN000:
                return function(i, j) {
                  return (i + j) % 2 == 0;
                };
              case QRMaskPattern.PATTERN001:
                return function(i, j) {
                  return i % 2 == 0;
                };
              case QRMaskPattern.PATTERN010:
                return function(i, j) {
                  return j % 3 == 0;
                };
              case QRMaskPattern.PATTERN011:
                return function(i, j) {
                  return (i + j) % 3 == 0;
                };
              case QRMaskPattern.PATTERN100:
                return function(i, j) {
                  return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
                };
              case QRMaskPattern.PATTERN101:
                return function(i, j) {
                  return i * j % 2 + i * j % 3 == 0;
                };
              case QRMaskPattern.PATTERN110:
                return function(i, j) {
                  return (i * j % 2 + i * j % 3) % 2 == 0;
                };
              case QRMaskPattern.PATTERN111:
                return function(i, j) {
                  return (i * j % 3 + (i + j) % 2) % 2 == 0;
                };
              default:
                throw "bad maskPattern:" + maskPattern;
            }
          };
          _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
            var a = qrPolynomial([1], 0);
            for (var i = 0; i < errorCorrectLength; i += 1) {
              a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0));
            }
            return a;
          };
          _this.getLengthInBits = function(mode, type) {
            if (1 <= type && type < 10) {
              switch (mode) {
                case QRMode.MODE_NUMBER:
                  return 10;
                case QRMode.MODE_ALPHA_NUM:
                  return 9;
                case QRMode.MODE_8BIT_BYTE:
                  return 8;
                case QRMode.MODE_KANJI:
                  return 8;
                default:
                  throw "mode:" + mode;
              }
            } else if (type < 27) {
              switch (mode) {
                case QRMode.MODE_NUMBER:
                  return 12;
                case QRMode.MODE_ALPHA_NUM:
                  return 11;
                case QRMode.MODE_8BIT_BYTE:
                  return 16;
                case QRMode.MODE_KANJI:
                  return 10;
                default:
                  throw "mode:" + mode;
              }
            } else if (type < 41) {
              switch (mode) {
                case QRMode.MODE_NUMBER:
                  return 14;
                case QRMode.MODE_ALPHA_NUM:
                  return 13;
                case QRMode.MODE_8BIT_BYTE:
                  return 16;
                case QRMode.MODE_KANJI:
                  return 12;
                default:
                  throw "mode:" + mode;
              }
            } else {
              throw "type:" + type;
            }
          };
          _this.getLostPoint = function(qrcode4) {
            var moduleCount = qrcode4.getModuleCount();
            var lostPoint = 0;
            for (var row = 0; row < moduleCount; row += 1) {
              for (var col = 0; col < moduleCount; col += 1) {
                var sameCount = 0;
                var dark = qrcode4.isDark(row, col);
                for (var r = -1; r <= 1; r += 1) {
                  if (row + r < 0 || moduleCount <= row + r) {
                    continue;
                  }
                  for (var c = -1; c <= 1; c += 1) {
                    if (col + c < 0 || moduleCount <= col + c) {
                      continue;
                    }
                    if (r == 0 && c == 0) {
                      continue;
                    }
                    if (dark == qrcode4.isDark(row + r, col + c)) {
                      sameCount += 1;
                    }
                  }
                }
                if (sameCount > 5) {
                  lostPoint += 3 + sameCount - 5;
                }
              }
            }
            ;
            for (var row = 0; row < moduleCount - 1; row += 1) {
              for (var col = 0; col < moduleCount - 1; col += 1) {
                var count = 0;
                if (qrcode4.isDark(row, col)) count += 1;
                if (qrcode4.isDark(row + 1, col)) count += 1;
                if (qrcode4.isDark(row, col + 1)) count += 1;
                if (qrcode4.isDark(row + 1, col + 1)) count += 1;
                if (count == 0 || count == 4) {
                  lostPoint += 3;
                }
              }
            }
            for (var row = 0; row < moduleCount; row += 1) {
              for (var col = 0; col < moduleCount - 6; col += 1) {
                if (qrcode4.isDark(row, col) && !qrcode4.isDark(row, col + 1) && qrcode4.isDark(row, col + 2) && qrcode4.isDark(row, col + 3) && qrcode4.isDark(row, col + 4) && !qrcode4.isDark(row, col + 5) && qrcode4.isDark(row, col + 6)) {
                  lostPoint += 40;
                }
              }
            }
            for (var col = 0; col < moduleCount; col += 1) {
              for (var row = 0; row < moduleCount - 6; row += 1) {
                if (qrcode4.isDark(row, col) && !qrcode4.isDark(row + 1, col) && qrcode4.isDark(row + 2, col) && qrcode4.isDark(row + 3, col) && qrcode4.isDark(row + 4, col) && !qrcode4.isDark(row + 5, col) && qrcode4.isDark(row + 6, col)) {
                  lostPoint += 40;
                }
              }
            }
            var darkCount = 0;
            for (var col = 0; col < moduleCount; col += 1) {
              for (var row = 0; row < moduleCount; row += 1) {
                if (qrcode4.isDark(row, col)) {
                  darkCount += 1;
                }
              }
            }
            var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
            lostPoint += ratio * 10;
            return lostPoint;
          };
          return _this;
        })();
        var QRMath = (function() {
          var EXP_TABLE = new Array(256);
          var LOG_TABLE = new Array(256);
          for (var i = 0; i < 8; i += 1) {
            EXP_TABLE[i] = 1 << i;
          }
          for (var i = 8; i < 256; i += 1) {
            EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
          }
          for (var i = 0; i < 255; i += 1) {
            LOG_TABLE[EXP_TABLE[i]] = i;
          }
          var _this = {};
          _this.glog = function(n) {
            if (n < 1) {
              throw "glog(" + n + ")";
            }
            return LOG_TABLE[n];
          };
          _this.gexp = function(n) {
            while (n < 0) {
              n += 255;
            }
            while (n >= 256) {
              n -= 255;
            }
            return EXP_TABLE[n];
          };
          return _this;
        })();
        function qrPolynomial(num, shift) {
          if (typeof num.length == "undefined") {
            throw num.length + "/" + shift;
          }
          var _num = (function() {
            var offset = 0;
            while (offset < num.length && num[offset] == 0) {
              offset += 1;
            }
            var _num2 = new Array(num.length - offset + shift);
            for (var i = 0; i < num.length - offset; i += 1) {
              _num2[i] = num[i + offset];
            }
            return _num2;
          })();
          var _this = {};
          _this.getAt = function(index) {
            return _num[index];
          };
          _this.getLength = function() {
            return _num.length;
          };
          _this.multiply = function(e) {
            var num2 = new Array(_this.getLength() + e.getLength() - 1);
            for (var i = 0; i < _this.getLength(); i += 1) {
              for (var j = 0; j < e.getLength(); j += 1) {
                num2[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i)) + QRMath.glog(e.getAt(j)));
              }
            }
            return qrPolynomial(num2, 0);
          };
          _this.mod = function(e) {
            if (_this.getLength() - e.getLength() < 0) {
              return _this;
            }
            var ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
            var num2 = new Array(_this.getLength());
            for (var i = 0; i < _this.getLength(); i += 1) {
              num2[i] = _this.getAt(i);
            }
            for (var i = 0; i < e.getLength(); i += 1) {
              num2[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i)) + ratio);
            }
            return qrPolynomial(num2, 0).mod(e);
          };
          return _this;
        }
        ;
        var QRRSBlock = (function() {
          var RS_BLOCK_TABLE = [
            // L
            // M
            // Q
            // H
            // 1
            [1, 26, 19],
            [1, 26, 16],
            [1, 26, 13],
            [1, 26, 9],
            // 2
            [1, 44, 34],
            [1, 44, 28],
            [1, 44, 22],
            [1, 44, 16],
            // 3
            [1, 70, 55],
            [1, 70, 44],
            [2, 35, 17],
            [2, 35, 13],
            // 4
            [1, 100, 80],
            [2, 50, 32],
            [2, 50, 24],
            [4, 25, 9],
            // 5
            [1, 134, 108],
            [2, 67, 43],
            [2, 33, 15, 2, 34, 16],
            [2, 33, 11, 2, 34, 12],
            // 6
            [2, 86, 68],
            [4, 43, 27],
            [4, 43, 19],
            [4, 43, 15],
            // 7
            [2, 98, 78],
            [4, 49, 31],
            [2, 32, 14, 4, 33, 15],
            [4, 39, 13, 1, 40, 14],
            // 8
            [2, 121, 97],
            [2, 60, 38, 2, 61, 39],
            [4, 40, 18, 2, 41, 19],
            [4, 40, 14, 2, 41, 15],
            // 9
            [2, 146, 116],
            [3, 58, 36, 2, 59, 37],
            [4, 36, 16, 4, 37, 17],
            [4, 36, 12, 4, 37, 13],
            // 10
            [2, 86, 68, 2, 87, 69],
            [4, 69, 43, 1, 70, 44],
            [6, 43, 19, 2, 44, 20],
            [6, 43, 15, 2, 44, 16],
            // 11
            [4, 101, 81],
            [1, 80, 50, 4, 81, 51],
            [4, 50, 22, 4, 51, 23],
            [3, 36, 12, 8, 37, 13],
            // 12
            [2, 116, 92, 2, 117, 93],
            [6, 58, 36, 2, 59, 37],
            [4, 46, 20, 6, 47, 21],
            [7, 42, 14, 4, 43, 15],
            // 13
            [4, 133, 107],
            [8, 59, 37, 1, 60, 38],
            [8, 44, 20, 4, 45, 21],
            [12, 33, 11, 4, 34, 12],
            // 14
            [3, 145, 115, 1, 146, 116],
            [4, 64, 40, 5, 65, 41],
            [11, 36, 16, 5, 37, 17],
            [11, 36, 12, 5, 37, 13],
            // 15
            [5, 109, 87, 1, 110, 88],
            [5, 65, 41, 5, 66, 42],
            [5, 54, 24, 7, 55, 25],
            [11, 36, 12, 7, 37, 13],
            // 16
            [5, 122, 98, 1, 123, 99],
            [7, 73, 45, 3, 74, 46],
            [15, 43, 19, 2, 44, 20],
            [3, 45, 15, 13, 46, 16],
            // 17
            [1, 135, 107, 5, 136, 108],
            [10, 74, 46, 1, 75, 47],
            [1, 50, 22, 15, 51, 23],
            [2, 42, 14, 17, 43, 15],
            // 18
            [5, 150, 120, 1, 151, 121],
            [9, 69, 43, 4, 70, 44],
            [17, 50, 22, 1, 51, 23],
            [2, 42, 14, 19, 43, 15],
            // 19
            [3, 141, 113, 4, 142, 114],
            [3, 70, 44, 11, 71, 45],
            [17, 47, 21, 4, 48, 22],
            [9, 39, 13, 16, 40, 14],
            // 20
            [3, 135, 107, 5, 136, 108],
            [3, 67, 41, 13, 68, 42],
            [15, 54, 24, 5, 55, 25],
            [15, 43, 15, 10, 44, 16],
            // 21
            [4, 144, 116, 4, 145, 117],
            [17, 68, 42],
            [17, 50, 22, 6, 51, 23],
            [19, 46, 16, 6, 47, 17],
            // 22
            [2, 139, 111, 7, 140, 112],
            [17, 74, 46],
            [7, 54, 24, 16, 55, 25],
            [34, 37, 13],
            // 23
            [4, 151, 121, 5, 152, 122],
            [4, 75, 47, 14, 76, 48],
            [11, 54, 24, 14, 55, 25],
            [16, 45, 15, 14, 46, 16],
            // 24
            [6, 147, 117, 4, 148, 118],
            [6, 73, 45, 14, 74, 46],
            [11, 54, 24, 16, 55, 25],
            [30, 46, 16, 2, 47, 17],
            // 25
            [8, 132, 106, 4, 133, 107],
            [8, 75, 47, 13, 76, 48],
            [7, 54, 24, 22, 55, 25],
            [22, 45, 15, 13, 46, 16],
            // 26
            [10, 142, 114, 2, 143, 115],
            [19, 74, 46, 4, 75, 47],
            [28, 50, 22, 6, 51, 23],
            [33, 46, 16, 4, 47, 17],
            // 27
            [8, 152, 122, 4, 153, 123],
            [22, 73, 45, 3, 74, 46],
            [8, 53, 23, 26, 54, 24],
            [12, 45, 15, 28, 46, 16],
            // 28
            [3, 147, 117, 10, 148, 118],
            [3, 73, 45, 23, 74, 46],
            [4, 54, 24, 31, 55, 25],
            [11, 45, 15, 31, 46, 16],
            // 29
            [7, 146, 116, 7, 147, 117],
            [21, 73, 45, 7, 74, 46],
            [1, 53, 23, 37, 54, 24],
            [19, 45, 15, 26, 46, 16],
            // 30
            [5, 145, 115, 10, 146, 116],
            [19, 75, 47, 10, 76, 48],
            [15, 54, 24, 25, 55, 25],
            [23, 45, 15, 25, 46, 16],
            // 31
            [13, 145, 115, 3, 146, 116],
            [2, 74, 46, 29, 75, 47],
            [42, 54, 24, 1, 55, 25],
            [23, 45, 15, 28, 46, 16],
            // 32
            [17, 145, 115],
            [10, 74, 46, 23, 75, 47],
            [10, 54, 24, 35, 55, 25],
            [19, 45, 15, 35, 46, 16],
            // 33
            [17, 145, 115, 1, 146, 116],
            [14, 74, 46, 21, 75, 47],
            [29, 54, 24, 19, 55, 25],
            [11, 45, 15, 46, 46, 16],
            // 34
            [13, 145, 115, 6, 146, 116],
            [14, 74, 46, 23, 75, 47],
            [44, 54, 24, 7, 55, 25],
            [59, 46, 16, 1, 47, 17],
            // 35
            [12, 151, 121, 7, 152, 122],
            [12, 75, 47, 26, 76, 48],
            [39, 54, 24, 14, 55, 25],
            [22, 45, 15, 41, 46, 16],
            // 36
            [6, 151, 121, 14, 152, 122],
            [6, 75, 47, 34, 76, 48],
            [46, 54, 24, 10, 55, 25],
            [2, 45, 15, 64, 46, 16],
            // 37
            [17, 152, 122, 4, 153, 123],
            [29, 74, 46, 14, 75, 47],
            [49, 54, 24, 10, 55, 25],
            [24, 45, 15, 46, 46, 16],
            // 38
            [4, 152, 122, 18, 153, 123],
            [13, 74, 46, 32, 75, 47],
            [48, 54, 24, 14, 55, 25],
            [42, 45, 15, 32, 46, 16],
            // 39
            [20, 147, 117, 4, 148, 118],
            [40, 75, 47, 7, 76, 48],
            [43, 54, 24, 22, 55, 25],
            [10, 45, 15, 67, 46, 16],
            // 40
            [19, 148, 118, 6, 149, 119],
            [18, 75, 47, 31, 76, 48],
            [34, 54, 24, 34, 55, 25],
            [20, 45, 15, 61, 46, 16]
          ];
          var qrRSBlock = function(totalCount, dataCount) {
            var _this2 = {};
            _this2.totalCount = totalCount;
            _this2.dataCount = dataCount;
            return _this2;
          };
          var _this = {};
          var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {
            switch (errorCorrectionLevel) {
              case QRErrorCorrectionLevel.L:
                return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
              case QRErrorCorrectionLevel.M:
                return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
              case QRErrorCorrectionLevel.Q:
                return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
              case QRErrorCorrectionLevel.H:
                return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
              default:
                return void 0;
            }
          };
          _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
            var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
            if (typeof rsBlock == "undefined") {
              throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
            }
            var length = rsBlock.length / 3;
            var list = [];
            for (var i = 0; i < length; i += 1) {
              var count = rsBlock[i * 3 + 0];
              var totalCount = rsBlock[i * 3 + 1];
              var dataCount = rsBlock[i * 3 + 2];
              for (var j = 0; j < count; j += 1) {
                list.push(qrRSBlock(totalCount, dataCount));
              }
            }
            return list;
          };
          return _this;
        })();
        var qrBitBuffer = function() {
          var _buffer = [];
          var _length = 0;
          var _this = {};
          _this.getBuffer = function() {
            return _buffer;
          };
          _this.getAt = function(index) {
            var bufIndex = Math.floor(index / 8);
            return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
          };
          _this.put = function(num, length) {
            for (var i = 0; i < length; i += 1) {
              _this.putBit((num >>> length - i - 1 & 1) == 1);
            }
          };
          _this.getLengthInBits = function() {
            return _length;
          };
          _this.putBit = function(bit) {
            var bufIndex = Math.floor(_length / 8);
            if (_buffer.length <= bufIndex) {
              _buffer.push(0);
            }
            if (bit) {
              _buffer[bufIndex] |= 128 >>> _length % 8;
            }
            _length += 1;
          };
          return _this;
        };
        var qrNumber = function(data) {
          var _mode = QRMode.MODE_NUMBER;
          var _data = data;
          var _this = {};
          _this.getMode = function() {
            return _mode;
          };
          _this.getLength = function(buffer) {
            return _data.length;
          };
          _this.write = function(buffer) {
            var data2 = _data;
            var i = 0;
            while (i + 2 < data2.length) {
              buffer.put(strToNum(data2.substring(i, i + 3)), 10);
              i += 3;
            }
            if (i < data2.length) {
              if (data2.length - i == 1) {
                buffer.put(strToNum(data2.substring(i, i + 1)), 4);
              } else if (data2.length - i == 2) {
                buffer.put(strToNum(data2.substring(i, i + 2)), 7);
              }
            }
          };
          var strToNum = function(s) {
            var num = 0;
            for (var i = 0; i < s.length; i += 1) {
              num = num * 10 + chatToNum(s.charAt(i));
            }
            return num;
          };
          var chatToNum = function(c) {
            if ("0" <= c && c <= "9") {
              return c.charCodeAt(0) - "0".charCodeAt(0);
            }
            throw "illegal char :" + c;
          };
          return _this;
        };
        var qrAlphaNum = function(data) {
          var _mode = QRMode.MODE_ALPHA_NUM;
          var _data = data;
          var _this = {};
          _this.getMode = function() {
            return _mode;
          };
          _this.getLength = function(buffer) {
            return _data.length;
          };
          _this.write = function(buffer) {
            var s = _data;
            var i = 0;
            while (i + 1 < s.length) {
              buffer.put(
                getCode(s.charAt(i)) * 45 + getCode(s.charAt(i + 1)),
                11
              );
              i += 2;
            }
            if (i < s.length) {
              buffer.put(getCode(s.charAt(i)), 6);
            }
          };
          var getCode = function(c) {
            if ("0" <= c && c <= "9") {
              return c.charCodeAt(0) - "0".charCodeAt(0);
            } else if ("A" <= c && c <= "Z") {
              return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
            } else {
              switch (c) {
                case " ":
                  return 36;
                case "$":
                  return 37;
                case "%":
                  return 38;
                case "*":
                  return 39;
                case "+":
                  return 40;
                case "-":
                  return 41;
                case ".":
                  return 42;
                case "/":
                  return 43;
                case ":":
                  return 44;
                default:
                  throw "illegal char :" + c;
              }
            }
          };
          return _this;
        };
        var qr8BitByte = function(data) {
          var _mode = QRMode.MODE_8BIT_BYTE;
          var _data = data;
          var _bytes = qrcode3.stringToBytes(data);
          var _this = {};
          _this.getMode = function() {
            return _mode;
          };
          _this.getLength = function(buffer) {
            return _bytes.length;
          };
          _this.write = function(buffer) {
            for (var i = 0; i < _bytes.length; i += 1) {
              buffer.put(_bytes[i], 8);
            }
          };
          return _this;
        };
        var qrKanji = function(data) {
          var _mode = QRMode.MODE_KANJI;
          var _data = data;
          var stringToBytes = qrcode3.stringToBytesFuncs["SJIS"];
          if (!stringToBytes) {
            throw "sjis not supported.";
          }
          !(function(c, code) {
            var test = stringToBytes(c);
            if (test.length != 2 || (test[0] << 8 | test[1]) != code) {
              throw "sjis not supported.";
            }
          })("\u53CB", 38726);
          var _bytes = stringToBytes(data);
          var _this = {};
          _this.getMode = function() {
            return _mode;
          };
          _this.getLength = function(buffer) {
            return ~~(_bytes.length / 2);
          };
          _this.write = function(buffer) {
            var data2 = _bytes;
            var i = 0;
            while (i + 1 < data2.length) {
              var c = (255 & data2[i]) << 8 | 255 & data2[i + 1];
              if (33088 <= c && c <= 40956) {
                c -= 33088;
              } else if (57408 <= c && c <= 60351) {
                c -= 49472;
              } else {
                throw "illegal char at " + (i + 1) + "/" + c;
              }
              c = (c >>> 8 & 255) * 192 + (c & 255);
              buffer.put(c, 13);
              i += 2;
            }
            if (i < data2.length) {
              throw "illegal char at " + (i + 1);
            }
          };
          return _this;
        };
        var byteArrayOutputStream = function() {
          var _bytes = [];
          var _this = {};
          _this.writeByte = function(b) {
            _bytes.push(b & 255);
          };
          _this.writeShort = function(i) {
            _this.writeByte(i);
            _this.writeByte(i >>> 8);
          };
          _this.writeBytes = function(b, off, len) {
            off = off || 0;
            len = len || b.length;
            for (var i = 0; i < len; i += 1) {
              _this.writeByte(b[i + off]);
            }
          };
          _this.writeString = function(s) {
            for (var i = 0; i < s.length; i += 1) {
              _this.writeByte(s.charCodeAt(i));
            }
          };
          _this.toByteArray = function() {
            return _bytes;
          };
          _this.toString = function() {
            var s = "";
            s += "[";
            for (var i = 0; i < _bytes.length; i += 1) {
              if (i > 0) {
                s += ",";
              }
              s += _bytes[i];
            }
            s += "]";
            return s;
          };
          return _this;
        };
        var base64EncodeOutputStream = function() {
          var _buffer = 0;
          var _buflen = 0;
          var _length = 0;
          var _base64 = "";
          var _this = {};
          var writeEncoded = function(b) {
            _base64 += String.fromCharCode(encode(b & 63));
          };
          var encode = function(n) {
            if (n < 0) {
            } else if (n < 26) {
              return 65 + n;
            } else if (n < 52) {
              return 97 + (n - 26);
            } else if (n < 62) {
              return 48 + (n - 52);
            } else if (n == 62) {
              return 43;
            } else if (n == 63) {
              return 47;
            }
            throw "n:" + n;
          };
          _this.writeByte = function(n) {
            _buffer = _buffer << 8 | n & 255;
            _buflen += 8;
            _length += 1;
            while (_buflen >= 6) {
              writeEncoded(_buffer >>> _buflen - 6);
              _buflen -= 6;
            }
          };
          _this.flush = function() {
            if (_buflen > 0) {
              writeEncoded(_buffer << 6 - _buflen);
              _buffer = 0;
              _buflen = 0;
            }
            if (_length % 3 != 0) {
              var padlen = 3 - _length % 3;
              for (var i = 0; i < padlen; i += 1) {
                _base64 += "=";
              }
            }
          };
          _this.toString = function() {
            return _base64;
          };
          return _this;
        };
        var base64DecodeInputStream = function(str) {
          var _str = str;
          var _pos = 0;
          var _buffer = 0;
          var _buflen = 0;
          var _this = {};
          _this.read = function() {
            while (_buflen < 8) {
              if (_pos >= _str.length) {
                if (_buflen == 0) {
                  return -1;
                }
                throw "unexpected end of file./" + _buflen;
              }
              var c = _str.charAt(_pos);
              _pos += 1;
              if (c == "=") {
                _buflen = 0;
                return -1;
              } else if (c.match(/^\s$/)) {
                continue;
              }
              _buffer = _buffer << 6 | decode(c.charCodeAt(0));
              _buflen += 6;
            }
            var n = _buffer >>> _buflen - 8 & 255;
            _buflen -= 8;
            return n;
          };
          var decode = function(c) {
            if (65 <= c && c <= 90) {
              return c - 65;
            } else if (97 <= c && c <= 122) {
              return c - 97 + 26;
            } else if (48 <= c && c <= 57) {
              return c - 48 + 52;
            } else if (c == 43) {
              return 62;
            } else if (c == 47) {
              return 63;
            } else {
              throw "c:" + c;
            }
          };
          return _this;
        };
        var gifImage = function(width, height) {
          var _width = width;
          var _height = height;
          var _data = new Array(width * height);
          var _this = {};
          _this.setPixel = function(x, y, pixel) {
            _data[y * _width + x] = pixel;
          };
          _this.write = function(out) {
            out.writeString("GIF87a");
            out.writeShort(_width);
            out.writeShort(_height);
            out.writeByte(128);
            out.writeByte(0);
            out.writeByte(0);
            out.writeByte(0);
            out.writeByte(0);
            out.writeByte(0);
            out.writeByte(255);
            out.writeByte(255);
            out.writeByte(255);
            out.writeString(",");
            out.writeShort(0);
            out.writeShort(0);
            out.writeShort(_width);
            out.writeShort(_height);
            out.writeByte(0);
            var lzwMinCodeSize = 2;
            var raster = getLZWRaster(lzwMinCodeSize);
            out.writeByte(lzwMinCodeSize);
            var offset = 0;
            while (raster.length - offset > 255) {
              out.writeByte(255);
              out.writeBytes(raster, offset, 255);
              offset += 255;
            }
            out.writeByte(raster.length - offset);
            out.writeBytes(raster, offset, raster.length - offset);
            out.writeByte(0);
            out.writeString(";");
          };
          var bitOutputStream = function(out) {
            var _out = out;
            var _bitLength = 0;
            var _bitBuffer = 0;
            var _this2 = {};
            _this2.write = function(data, length) {
              if (data >>> length != 0) {
                throw "length over";
              }
              while (_bitLength + length >= 8) {
                _out.writeByte(255 & (data << _bitLength | _bitBuffer));
                length -= 8 - _bitLength;
                data >>>= 8 - _bitLength;
                _bitBuffer = 0;
                _bitLength = 0;
              }
              _bitBuffer = data << _bitLength | _bitBuffer;
              _bitLength = _bitLength + length;
            };
            _this2.flush = function() {
              if (_bitLength > 0) {
                _out.writeByte(_bitBuffer);
              }
            };
            return _this2;
          };
          var getLZWRaster = function(lzwMinCodeSize) {
            var clearCode = 1 << lzwMinCodeSize;
            var endCode = (1 << lzwMinCodeSize) + 1;
            var bitLength = lzwMinCodeSize + 1;
            var table = lzwTable();
            for (var i = 0; i < clearCode; i += 1) {
              table.add(String.fromCharCode(i));
            }
            table.add(String.fromCharCode(clearCode));
            table.add(String.fromCharCode(endCode));
            var byteOut = byteArrayOutputStream();
            var bitOut = bitOutputStream(byteOut);
            bitOut.write(clearCode, bitLength);
            var dataIndex = 0;
            var s = String.fromCharCode(_data[dataIndex]);
            dataIndex += 1;
            while (dataIndex < _data.length) {
              var c = String.fromCharCode(_data[dataIndex]);
              dataIndex += 1;
              if (table.contains(s + c)) {
                s = s + c;
              } else {
                bitOut.write(table.indexOf(s), bitLength);
                if (table.size() < 4095) {
                  if (table.size() == 1 << bitLength) {
                    bitLength += 1;
                  }
                  table.add(s + c);
                }
                s = c;
              }
            }
            bitOut.write(table.indexOf(s), bitLength);
            bitOut.write(endCode, bitLength);
            bitOut.flush();
            return byteOut.toByteArray();
          };
          var lzwTable = function() {
            var _map = {};
            var _size = 0;
            var _this2 = {};
            _this2.add = function(key) {
              if (_this2.contains(key)) {
                throw "dup key:" + key;
              }
              _map[key] = _size;
              _size += 1;
            };
            _this2.size = function() {
              return _size;
            };
            _this2.indexOf = function(key) {
              return _map[key];
            };
            _this2.contains = function(key) {
              return typeof _map[key] != "undefined";
            };
            return _this2;
          };
          return _this;
        };
        var createDataURL = function(width, height, getPixel) {
          var gif = gifImage(width, height);
          for (var y = 0; y < height; y += 1) {
            for (var x = 0; x < width; x += 1) {
              gif.setPixel(x, y, getPixel(x, y));
            }
          }
          var b = byteArrayOutputStream();
          gif.write(b);
          var base64 = base64EncodeOutputStream();
          var bytes = b.toByteArray();
          for (var i = 0; i < bytes.length; i += 1) {
            base64.writeByte(bytes[i]);
          }
          base64.flush();
          return "data:image/gif;base64," + base64;
        };
        return qrcode3;
      })();
      !(function() {
        qrcode2.stringToBytesFuncs["UTF-8"] = function(s) {
          function toUTF8Array(str) {
            var utf8 = [];
            for (var i = 0; i < str.length; i++) {
              var charcode = str.charCodeAt(i);
              if (charcode < 128) utf8.push(charcode);
              else if (charcode < 2048) {
                utf8.push(
                  192 | charcode >> 6,
                  128 | charcode & 63
                );
              } else if (charcode < 55296 || charcode >= 57344) {
                utf8.push(
                  224 | charcode >> 12,
                  128 | charcode >> 6 & 63,
                  128 | charcode & 63
                );
              } else {
                i++;
                charcode = 65536 + ((charcode & 1023) << 10 | str.charCodeAt(i) & 1023);
                utf8.push(
                  240 | charcode >> 18,
                  128 | charcode >> 12 & 63,
                  128 | charcode >> 6 & 63,
                  128 | charcode & 63
                );
              }
            }
            return utf8;
          }
          return toUTF8Array(s);
        };
      })();
      (function(factory) {
        if (typeof define === "function" && define.amd) {
          define([], factory);
        } else if (typeof exports === "object") {
          module.exports = factory();
        }
      })(function() {
        return qrcode2;
      });
    }
  });

  // ../../../../private/tmp/obsidian-share-shim.ts
  function normalizePath(path) {
    return path.replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/|\/$/g, "");
  }
  function getLanguage() {
    return "zh-CN";
  }

  // src/services/ShareImageService.ts
  var import_qrcode_generator = __toESM(require_qrcode(), 1);

  // src/domain/attachments.ts
  var IMAGE_EXTENSIONS = /* @__PURE__ */ new Set([
    "avif",
    "bmp",
    "gif",
    "jpeg",
    "jpg",
    "png",
    "svg",
    "webp"
  ]);
  function attachmentExtension(path) {
    const clean = path.split(/[?#]/, 1)[0] ?? path;
    const slash = clean.lastIndexOf("/");
    const name = slash >= 0 ? clean.slice(slash + 1) : clean;
    const dot = name.lastIndexOf(".");
    return dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
  }
  function isImageAttachment(path) {
    return IMAGE_EXTENSIONS.has(attachmentExtension(path));
  }

  // src/domain/entryDisplay.ts
  function stripEntryTags(body, tags) {
    let result = body;
    for (const tag of new Set(tags)) {
      const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      result = result.replace(new RegExp(`#${escaped}(?=\\s|$)`, "g"), "");
    }
    return result.replace(/[ \t]{2,}/g, " ").replace(/[ \t]+\n/g, "\n").trim();
  }

  // src/i18n/en.ts
  var en = {
    "brand.tagline": "AI writes its own. I write mine.",
    "ribbon.open": "Open Inkprint",
    "command.openJournal": "Open journal",
    "nav.journal": "Today",
    "nav.tags": "Tags",
    "nav.tasks": "Future tasks",
    "nav.stats": "Stats",
    "nav.vault": "Vault",
    "nav.search": "Search",
    "dock.journal": "Today",
    "dock.tasks": "Tasks",
    "dock.stats": "Stats",
    "dock.vault": "Files",
    "dock.write": "Write",
    "common.cancel": "Cancel",
    "common.close": "Close",
    "common.save": "Save",
    "common.delete": "Delete",
    "common.rename": "Rename",
    "common.record": "Record",
    "common.records": "records",
    "common.openDay": "Open day",
    "common.backToDay": "Back to that day",
    "common.today": "Today",
    "common.yesterday": "Yesterday",
    "common.loading": "Loading\u2026",
    "empty.tags": "No tags yet.",
    "empty.search": "No matching records.",
    "empty.comments": "No matching records.",
    "sidebar.menu": "Open Inkprint menu",
    "sidebar.mainNav": "Main navigation",
    "sidebar.notes": "Entries",
    "sidebar.days": "Days",
    "sidebar.tags": "Tags",
    "sidebar.today": "Back to today and start writing",
    "sidebar.expand": "Show sidebar",
    "sidebar.refresh": "Refresh current page",
    "sidebar.collapse": "Collapse sidebar",
    "sidebar.popularTags": "Popular tags",
    "sidebar.tagAria": "{name}, {count} records",
    "sidebar.tagsEmpty": "Your frequently used tags will appear after your first entry.",
    "sidebar.trash": "Trash",
    "sidebar.trashManaged": "Managed by Obsidian",
    "sidebar.loadingPage": "Organizing this page\u2026",
    "sidebar.pageError": "Page failed to load.",
    "trash.title": "Trash",
    "trash.open": "Open trash information",
    "trash.desc": "Deletion remains under Obsidian's control; Inkprint only keeps the entrance nearby.",
    "trash.checking": "Checking the vault trash\u2026",
    "trash.countSuffix": "items stored in the vault's .trash",
    "trash.restoreHint": "Open .trash in your system file manager to restore items. Items beyond the display limit remain available.",
    "trash.systemTitle": "Managed by the system or Obsidian settings",
    "trash.systemDesc": "No enumerable in-vault trash is available. If Obsidian uses the system trash, restore from macOS Trash.",
    "trash.apiNote": "Obsidian does not expose a public API for enumerating the system trash, so Inkprint follows the system setting and never rewrites trash data.",
    "journal.today": "Today",
    "journal.past": "Past",
    "journal.future": "Future",
    "journal.mobileSubtitle": "Choose a day in the calendar, then write into that day's Markdown.",
    "journal.desktopSubtitle": "Capture this moment into today's Daily note.",
    "journal.subtitleCurrent": "Write this moment into today's timeline.",
    "journal.subtitlePast": "{date} \xB7 Revisit what remains from this day",
    "journal.subtitleFuture": "{date} \xB7 This day has not arrived yet",
    "journal.previousMonth": "Previous month",
    "journal.nextMonth": "Next month",
    "journal.calendarAria": "Journal calendar",
    "journal.timelineAria": "Entries for this day",
    "journal.dayAria": "{date}",
    "journal.imageCount": "{count} images",
    "journal.recordCount": "{count} records",
    "journal.oneRecord": "Entry",
    "journal.todayTasks": "Today's tasks",
    "journal.dayTasks": "Tasks that day",
    "journal.futureTasks": "Future tasks",
    "journal.futureTaskCount": "{count} items",
    "journal.backToSource": "Back to source",
    "journal.emptyPast": "No trace was left on this day. You can add a reflection from today's composer.",
    "journal.empty": "No entries yet.",
    "journal.edit": "Edit",
    "journal.shareImage": "Share image",
    "journal.viewRelations": "View relations",
    "journal.relationsCount": "View relations {count}",
    "journal.legacyMeta": "Legacy",
    "journal.longformMeta": "Longform",
    "journal.editedAt": "Edited {time}",
    "journal.updated": "Entry updated.",
    "journal.saved": "Saved to today's journal.",
    "journal.longformCreated": "Longform created; the Daily entry and reference were kept.",
    "journal.longformEntry": "Created longform: {title}",
    "journal.relationLoadFailed": "Could not load records for relation.",
    "journal.shareFailed": "Could not create the share image.",
    "composer.writeLabel": "Daily entry input",
    "composer.writePlaceholder": "What would you like to capture?",
    "composer.editPlaceholder": "Edit this entry",
    "composer.pastPlaceholder": "This day is read-only. The timeline remains available.",
    "composer.futurePlaceholder": "This day has not arrived yet. Existing plans remain available.",
    "composer.tag": "Tag",
    "composer.relate": "Relate",
    "composer.attachment": "Attachment",
    "composer.attachmentInsertFailed": "Failed to insert attachment.",
    "composer.image": "Image",
    "composer.imageInserted": "Inserted",
    "composer.removeImage": "Remove image",
    "composer.futureTask": "Future task",
    "composer.longform": "Longform",
    "composer.more": "More",
    "composer.send": "Send",
    "composer.saveToday": "Save to today",
    "composer.saveChanges": "Save changes",
    "composer.cancelEdit": "Cancel",
    "composer.cancelEditAria": "Cancel editing",
    "prompt.mood": "How-I-feel",
    "prompt.tomorrow": "Note-to-tomorrow",
    "prompt.moment": "Moment-to-remember",
    "composer.empty": "Write something before saving.",
    "composer.saveFailed": "Save failed. Try again.",
    "composer.longformNeedsBody": "Write the body before creating a longform note.",
    "relation.title": "Relations",
    "relation.longform": "Longform \xB7 Relations",
    "relation.entry": "Entry \xB7 Relations",
    "relation.summary": "Links {outgoing} \xB7 Linked by {incoming}",
    "relation.empty": "No relations yet. Use \u201CRelate\u201D in the composer to add one.",
    "relation.imageOnly": "(image or reference only)",
    "relation.outgoingTitle": "This entry references",
    "relation.outgoing": "Outgoing link",
    "relation.openTarget": "Open relation target",
    "relation.close": "Close relation details",
    "relationPicker.title": "Relate another record",
    "relationPicker.desc": "Choose a record and Inkprint inserts an Obsidian block link automatically.",
    "relationPicker.search": "Search date, body, or longform title",
    "relationPicker.empty": "No records available to relate.",
    "relationPicker.daily": "Daily entry",
    "relationPicker.longform": "Longform",
    "futureTask.title": "Future task",
    "futureTask.desc": "Write the task, then choose when it should reappear.",
    "futureTask.content": "Task (optional)",
    "futureTask.placeholder": "For example: finish reading a book",
    "futureTask.add7": "In 7 days",
    "futureTask.add30": "In 30 days",
    "futureTask.previousMonth": "Previous month",
    "futureTask.nextMonth": "Next month",
    "search.title": "Search",
    "search.desc": "Search entries, longform notes, and tags.",
    "search.placeholder": "Search body, book, or tag",
    "search.aria": "Search journal and longform",
    "search.longform": "Longform \xB7 {title}",
    "tag.title": "Tags",
    "tag.desc": "Tags are content entrances. Choose one to revisit related records.",
    "tag.records": "Tag entries",
    "tag.empty": "No tags yet.",
    "tag.noMatches": "No matching records.",
    "stats.title": "Stats",
    "stats.desc": "Statistics are derived directly from Daily Markdown.",
    "stats.allNotes": "Entries",
    "stats.allWords": "Words",
    "stats.activeDays": "Days",
    "stats.week": "Week",
    "stats.month": "Month",
    "stats.year": "Year",
    "stats.weekTitle": "This week",
    "stats.yearTitle": "{year}",
    "stats.count": "{count} entries",
    "stats.overview": "Overview",
    "stats.tags": "Popular tags",
    "stats.tagCount": "Tags",
    "stats.avgWords": "Avg. per entry",
    "stats.maxPerDay": "Max per day",
    "stats.chartAria": "Entry count trend",
    "tasks.title": "Future tasks",
    "tasks.desc": "New tasks are written into today's Daily and organized here.",
    "tasks.new": "\uFF0B New task",
    "tasks.pending": "Pending",
    "tasks.today": "Today",
    "tasks.tomorrow": "Tomorrow",
    "tasks.completion": "Completion",
    "tasks.completed": "Completed {count}",
    "tasks.scheduled": "Scheduled {count}",
    "tasks.overdue": "Overdue {count}",
    "tasks.noOverdue": "No overdue",
    "tasks.scheduledGroup": "Scheduled",
    "tasks.regularGroup": "Regular tasks",
    "tasks.all": "All",
    "tasks.emptyAllDone": "All current tasks are complete",
    "tasks.empty": "No tasks yet",
    "tasks.emptyHint": "Create the next task, or return to today and write.",
    "tasks.emptyHintFirst": "Create one from the top right, or return to today and write.",
    "tasks.scheduledEmpty": "No tasks have a specific date.",
    "tasks.regularEmpty": "No undated tasks.",
    "tasks.task": "Task",
    "tasks.taskPlaceholder": "For example: finish reading a book",
    "tasks.dateOptional": "Date (optional)",
    "tasks.create": "Create task",
    "tasks.needsContent": "Write the task first.",
    "tasks.created": "Task created.",
    "tasks.updateFailed": "Could not update task.",
    "tasks.added7": "In 7 days",
    "tasks.add30": "In 30 days",
    "tasks.recordedOn": "Recorded {date}",
    "tasks.scheduledOn": "Scheduled {date} \xB7 Recorded {date2}",
    "vault.title": "Vault",
    "vault.desc": "Browse folders, inspect templates, and create Markdown files.",
    "vault.folder": "Folder",
    "vault.template": "Template",
    "vault.newNote": "\uFF0B New note",
    "vault.rename": "Rename",
    "vault.usesTemplate": "This folder uses a template",
    "vault.markdown": "Markdown",
    "vault.emptyFolder": "No Markdown files in this folder.",
    "vault.updated": "Updated {date}",
    "vault.renamed": "Folder renamed.",
    "vault.renameTitle": "Rename folder",
    "vault.newFolderName": "New folder name",
    "vault.renameEmpty": "Folder name cannot be empty.",
    "vault.renameFailed": "Could not rename folder.",
    "vault.deleted": "Moved to Obsidian trash.",
    "vault.deleteFailed": "Could not move the item to trash.",
    "longform.title": "Create longform",
    "longform.desc": "The body will move into a standalone Markdown note; today's Daily keeps a summary and return link.",
    "longform.titleLabel": "Title",
    "longform.titlePlaceholder": "Longform title",
    "longform.folder": "Save to",
    "longform.folderAria": "Folder where the longform note will be saved",
    "longform.root": "Vault root",
    "longform.noTemplate": "This folder has no Template.md.",
    "longform.templateDetected": "Template detected",
    "longform.templateUses": "Uses template: {path}",
    "longform.create": "Create longform",
    "longform.needsTitle": "Enter a longform title.",
    "longform.failed": "Could not create longform.",
    "share.title": "Share card ready",
    "share.modalDesc": "A collectible little card for a thought worth keeping.",
    "share.alt": "Inkprint human-written journal card",
    "share.open": "Open in Obsidian",
    "share.editedAt": "edited {time}",
    "share.eyebrow": "INKPRINT \xB7 HUMAN NOTE",
    "share.manifesto": "AI writes its own. I write mine.",
    "share.badge": "MINE",
    "share.humanNote": "Written by me, not generated.",
    "share.image": "Image: {name}",
    "share.attachment": "Attachment: {name}",
    "share.blank": "(blank entry)",
    "composer.toggleTaskDone": "Mark task complete",
    "composer.toggleTaskUndo": "Mark task incomplete",
    "error.emptyEntry": "Entry content cannot be empty.",
    "error.dailyMissing": "Could not find this day's Daily note.",
    "error.entryMissing": "Could not find the entry to edit.",
    "error.legacyReadOnly": "This legacy entry is read-only in Inkprint.",
    "error.entryReload": "The entry could not be read after updating.",
    "error.checkboxFileMissing": "The Markdown file for this date does not exist.",
    "error.checkboxMoved": "The checkbox moved. Refresh and try again.",
    "error.shareUnavailable": "This environment cannot create a share image.",
    "error.shareCreate": "Could not create the share image.",
    "vault.folderAria": "Folders",
    "vault.folderContentAria": "Contents of {name}",
    "vault.root": "Vault root",
    "vault.renameRoot": "The vault root cannot be renamed.",
    "vault.nameExists": "A folder or file with this name already exists.",
    "vault.uniqueNameFailed": "Could not create a unique filename.",
    "vault.unnamed": "Untitled",
    "settings.language": "Language",
    "settings.languageDesc": "Follow Obsidian, or force Chinese or English.",
    "settings.auto": "Follow Obsidian",
    "settings.zh": "\u4E2D\u6587",
    "settings.en": "English",
    "settings.group.storage": "Storage",
    "settings.dailyFolder": "Daily folder",
    "settings.dailyFolderDesc": "Folder used for Daily Notes.",
    "settings.dailyHeading": "Daily heading",
    "settings.dailyHeadingDesc": "For example: ## Journal",
    "settings.dailyTemplate": "Daily template",
    "settings.dailyTemplateDesc": "Template/Daily.md. Can be empty.",
    "settings.templatesFolder": "Templates folder",
    "settings.templatesFolderDesc": "Folder containing daily and longform templates.",
    "settings.booksFolder": "Books folder",
    "settings.booksFolderDesc": "Location reserved for book files.",
    "settings.longformFolder": "Longform folder",
    "settings.longformFolderDesc": "Default folder for standalone longform notes.",
    "settings.writing": "Writing",
    "settings.recognizeLegacy": "Recognize legacy daily entries",
    "settings.recognizeLegacyDesc": "Read legacy Thino/Knomo-style - HH:mm, - HH:mm:ss, and - [ ] HH:mm entries without rewriting them.",
    "settings.keepFocus": "Keep focus after saving",
    "settings.keepFocusDesc": "Continue writing in the current composer after saving.",
    "settings.composerTags": "Composer prompt tags",
    "settings.composerTagsDesc": "One tag per line. Empty restores: {tags}.",
    "settings.calendar": "Calendar",
    "settings.weekStart": "Week starts on",
    "settings.weekStartDesc": "Determines calendar ordering.",
    "settings.monday": "Monday",
    "settings.sunday": "Sunday",
    "settings.shareCard": "Share card",
    "settings.shareCardStyle": "Card style",
    "settings.shareCardStyleDesc": "Playful is the default; minimal keeps lighter line decoration; clean removes illustration and doodles.",
    "settings.shareStylePlayful": "Playful ink drop",
    "settings.shareStyleMinimal": "Soft linework",
    "settings.shareStyleClean": "Clean typography",
    "settings.shareMascotEnabled": "Show ink-drop character",
    "settings.shareMascotEnabledDesc": "Turn off to remove the character while keeping your chosen paper style, footer, and QR code.",
    "settings.shareFooterText": "Footer statement",
    "settings.shareFooterTextDesc": "Leave empty to use: AI writes its own. I write mine. Up to 120 characters.",
    "settings.shareQrEnabled": "Show QR code",
    "settings.shareQrEnabledDesc": "Generated locally without any network request.",
    "settings.shareQrUrl": "QR destination",
    "settings.shareQrUrlDesc": "Defaults to the Inkprint repository. Replace it with the Obsidian plugin listing or any custom address.",
    "settings.appearance": "Appearance",
    "settings.reduceTransparency": "Reduce transparency",
    "settings.reduceTransparencyDesc": "Use solid backgrounds for mobile navigation, drawers, and relation details.",
    "settings.advanced": "Advanced",
    "settings.reloadView": "Reload view",
    "settings.reloadViewDesc": "Reload open Inkprint views after changing settings.",
    "settings.reloaded": "Inkprint views reloaded."
  };

  // src/i18n/zh.ts
  var zh = {
    "brand.tagline": "AI \u5199\u7684\u662F AI \u7684\uFF0C\u6211\u5199\u7684\u624D\u662F\u6211\u7684\u3002",
    "ribbon.open": "\u6253\u5F00 Inkprint",
    "command.openJournal": "\u6253\u5F00\u65E5\u8BB0",
    "nav.journal": "\u4ECA\u65E5\u8BB0\u5F55",
    "nav.tags": "\u6807\u7B7E\u6D4F\u89C8",
    "nav.tasks": "\u672A\u6765\u5F85\u529E",
    "nav.stats": "\u8BB0\u5F55\u7EDF\u8BA1",
    "nav.vault": "\u6587\u4EF6\u603B\u89C8",
    "nav.search": "\u5168\u5C40\u641C\u7D22",
    "dock.journal": "\u4ECA\u65E5",
    "dock.tasks": "\u5F85\u529E",
    "dock.stats": "\u7EDF\u8BA1",
    "dock.vault": "\u6587\u4EF6",
    "dock.write": "\u8BB0\u5F55",
    "common.cancel": "\u53D6\u6D88",
    "common.close": "\u5173\u95ED",
    "common.save": "\u4FDD\u5B58",
    "common.delete": "\u5220\u9664",
    "common.rename": "\u91CD\u547D\u540D",
    "common.record": "\u8BB0\u5F55",
    "common.records": "\u6761\u8BB0\u5F55",
    "common.openDay": "\u6253\u5F00\u5F53\u5929",
    "common.backToDay": "\u56DE\u5230\u90A3\u5929",
    "common.today": "\u4ECA\u5929",
    "common.yesterday": "\u6628\u5929",
    "common.loading": "\u6B63\u5728\u52A0\u8F7D\u2026",
    "empty.tags": "\u8FD8\u6CA1\u6709\u6807\u7B7E\u3002",
    "empty.search": "\u6CA1\u6709\u627E\u5230\u5339\u914D\u8BB0\u5F55\u3002",
    "empty.comments": "\u6CA1\u6709\u5339\u914D\u8BB0\u5F55\u3002",
    "sidebar.menu": "\u6253\u5F00 Inkprint \u83DC\u5355",
    "sidebar.mainNav": "\u4E3B\u5BFC\u822A",
    "sidebar.notes": "\u7B14\u8BB0",
    "sidebar.days": "\u8BB0\u5F55\u5929\u6570",
    "sidebar.tags": "\u6807\u7B7E",
    "sidebar.today": "\u56DE\u5230\u4ECA\u5929\u5E76\u5F00\u59CB\u8BB0\u5F55",
    "sidebar.expand": "\u663E\u793A\u4FA7\u680F",
    "sidebar.refresh": "\u5237\u65B0\u5F53\u524D\u9875\u9762",
    "sidebar.collapse": "\u6536\u8D77\u4FA7\u680F",
    "sidebar.popularTags": "\u5E38\u7528\u6807\u7B7E",
    "sidebar.tagAria": "{name}\uFF0C{count} \u6761\u8BB0\u5F55",
    "sidebar.tagsEmpty": "\u5199\u4E0B\u7B2C\u4E00\u6761\u8BB0\u5F55\u540E\uFF0C\u5E38\u7528\u6807\u7B7E\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002",
    "sidebar.trash": "\u56DE\u6536\u7AD9",
    "sidebar.trashManaged": "\u7531 Obsidian \u63A5\u7BA1",
    "sidebar.loadingPage": "\u6B63\u5728\u6574\u7406\u8FD9\u4E00\u9875\u2026\u2026",
    "sidebar.pageError": "\u9875\u9762\u52A0\u8F7D\u5931\u8D25\u3002",
    "trash.title": "\u56DE\u6536\u7AD9",
    "trash.open": "\u6253\u5F00\u56DE\u6536\u7AD9\u8BF4\u660E",
    "trash.desc": "\u5220\u9664\u4ECD\u7531 Obsidian \u7BA1\u7406\uFF0CInkprint \u53EA\u8D1F\u8D23\u628A\u5165\u53E3\u653E\u5728\u624B\u8FB9\u3002",
    "trash.checking": "\u6B63\u5728\u68C0\u67E5 Vault \u5185\u7684\u56DE\u6536\u7AD9\u2026",
    "trash.countSuffix": "\u4E2A\u9879\u76EE\u4FDD\u5B58\u5728 Vault \u5185\u7684 .trash",
    "trash.restoreHint": "\u53EF\u5728\u7CFB\u7EDF\u6587\u4EF6\u7BA1\u7406\u5668\u4E2D\u6253\u5F00 .trash \u6062\u590D\uFF1B\u8D85\u8FC7\u663E\u793A\u4E0A\u9650\u7684\u9879\u76EE\u4ECD\u4F1A\u4FDD\u7559\u3002",
    "trash.systemTitle": "\u7531\u7CFB\u7EDF\u6216 Obsidian \u8BBE\u7F6E\u63A5\u7BA1",
    "trash.systemDesc": "\u5F53\u524D\u6CA1\u6709\u53EF\u679A\u4E3E\u7684 Vault \u5185\u56DE\u6536\u7AD9\u3002\u82E5 Obsidian \u8BBE\u7F6E\u4E3A\u201C\u7CFB\u7EDF\u5E9F\u7EB8\u7BD3\u201D\uFF0C\u8BF7\u4ECE macOS \u5E9F\u7EB8\u7BD3\u6062\u590D\u3002",
    "trash.apiNote": "Obsidian \u6CA1\u6709\u5411\u7B2C\u4E09\u65B9\u63D2\u4EF6\u5F00\u653E\u679A\u4E3E\u7CFB\u7EDF\u5E9F\u7EB8\u7BD3\u7684\u516C\u5171 API\uFF1BInkprint \u56E0\u6B64\u9075\u5B88\u7CFB\u7EDF\u8BBE\u7F6E\uFF0C\u4E0D\u4F1A\u81EA\u884C\u6539\u5199\u56DE\u6536\u7AD9\u3002",
    "journal.today": "\u4ECA\u5929",
    "journal.past": "\u66FE\u7ECF",
    "journal.future": "\u5C06\u6765",
    "journal.mobileSubtitle": "\u5728\u65E5\u5386\u91CC\u9009\u4E00\u5929\uFF0C\u518D\u5199\u8FDB\u5F53\u5929\u7684 Markdown\u3002",
    "journal.desktopSubtitle": "\u628A\u6B64\u523B\u5199\u4E0B\u6765\uFF0C\u4FDD\u5B58\u5230\u4ECA\u5929\u7684 Daily\u3002",
    "journal.subtitleCurrent": "\u628A\u6B64\u523B\u5199\u4E0B\u6765\uFF0C\u7559\u5230\u4ECA\u5929\u7684\u65F6\u95F4\u7EBF\u4E0A\u3002",
    "journal.subtitlePast": "{date} \xB7 \u56DE\u671B\u8FD9\u4E00\u5929\u7559\u4E0B\u7684\u75D5\u8FF9",
    "journal.subtitleFuture": "{date} \xB7 \u8FD9\u4E00\u5929\u5C1A\u672A\u5230\u6765",
    "journal.previousMonth": "\u4E0A\u4E2A\u6708",
    "journal.nextMonth": "\u4E0B\u4E2A\u6708",
    "journal.calendarAria": "\u65E5\u8BB0\u65E5\u5386",
    "journal.timelineAria": "\u5F53\u5929\u8BB0\u5F55",
    "journal.dayAria": "{date}",
    "journal.imageCount": "{count} \u5F20\u56FE\u7247",
    "journal.recordCount": "{count} \u6761\u8BB0\u5F55",
    "journal.oneRecord": "\u8BB0\u5F55",
    "journal.todayTasks": "\u4ECA\u65E5\u5F85\u529E",
    "journal.dayTasks": "\u5F53\u65E5\u5F85\u529E",
    "journal.futureTasks": "\u672A\u6765\u5F85\u529E",
    "journal.futureTaskCount": "{count} \u4EF6",
    "journal.backToSource": "\u56DE\u5230\u6765\u6E90",
    "journal.emptyPast": "\u8FD9\u4E00\u5929\u6CA1\u6709\u7559\u4E0B\u8BB0\u5F55\u3002\u53EF\u4EE5\u4ECE\u4ECA\u5929\u7684\u8F93\u5165\u6846\u5199\u4E00\u6761\u56DE\u671B\u3002",
    "journal.empty": "\u8FD8\u6CA1\u6709\u8BB0\u5F55\u3002",
    "journal.edit": "\u7F16\u8F91",
    "journal.shareImage": "\u5206\u4EAB\u6210\u56FE",
    "journal.viewRelations": "\u67E5\u770B\u5173\u8054",
    "journal.relationsCount": "\u67E5\u770B\u5173\u8054 {count}",
    "journal.legacyMeta": "\u65E7\u65E5\u8BB0",
    "journal.longformMeta": "\u957F\u6587",
    "journal.editedAt": "\u7F16\u8F91\u4E8E {time}",
    "journal.updated": "\u8BB0\u5F55\u5DF2\u66F4\u65B0\u3002",
    "journal.saved": "\u5DF2\u6536\u8FDB\u4ECA\u5929\u7684\u65E5\u8BB0\u3002",
    "journal.longformCreated": "\u957F\u6587\u5DF2\u521B\u5EFA\uFF0CDaily \u5165\u53E3\u548C\u5F15\u7528\u5DF2\u4FDD\u7559\u3002",
    "journal.longformEntry": "\u521B\u5EFA\u957F\u6587\uFF1A{title}",
    "journal.relationLoadFailed": "\u52A0\u8F7D\u5173\u8054\u8BB0\u5F55\u5931\u8D25\u3002",
    "journal.shareFailed": "\u751F\u6210\u5206\u4EAB\u56FE\u5931\u8D25\u3002",
    "composer.writeLabel": "\u5199\u4E0B\u8FD9\u4E00\u5929\u7684\u8BB0\u5F55",
    "composer.writePlaceholder": "\u6B64\u523B\uFF0C\u60F3\u8BB0\u4E0B\u4EC0\u4E48\uFF1F",
    "composer.editPlaceholder": "\u4FEE\u6539\u8FD9\u6761\u8BB0\u5F55",
    "composer.pastPlaceholder": "\u8FD9\u4E00\u5929\u7684\u8BB0\u5F55\u53EA\u8BFB\uFF0C\u53EF\u4EE5\u67E5\u770B\u7559\u4E0B\u7684\u65F6\u95F4\u7EBF\u3002",
    "composer.futurePlaceholder": "\u8FD9\u4E00\u5929\u5C1A\u672A\u5230\u6765\uFF0C\u5148\u770B\u770B\u5DF2\u6709\u8BA1\u5212\u3002",
    "composer.tag": "\u6807\u7B7E",
    "composer.relate": "\u5173\u8054",
    "composer.attachment": "\u9644\u4EF6",
    "composer.attachmentInsertFailed": "\u63D2\u5165\u9644\u4EF6\u5931\u8D25\u3002",
    "composer.image": "\u56FE\u7247",
    "composer.imageInserted": "\u5DF2\u63D2\u5165",
    "composer.removeImage": "\u79FB\u9664\u56FE\u7247",
    "composer.futureTask": "\u672A\u6765\u5F85\u529E",
    "composer.longform": "\u521B\u5EFA\u957F\u6587",
    "composer.more": "\u66F4\u591A",
    "composer.send": "\u53D1\u9001",
    "composer.saveToday": "\u6536\u8FDB\u4ECA\u5929",
    "composer.saveChanges": "\u4FDD\u5B58\u4FEE\u6539",
    "composer.cancelEdit": "\u53D6\u6D88",
    "composer.cancelEditAria": "\u53D6\u6D88\u7F16\u8F91",
    "prompt.mood": "\u6B64\u523B\u7684\u5FC3\u60C5",
    "prompt.tomorrow": "\u5BF9\u660E\u5929\u8BF4\u53E5\u8BDD",
    "prompt.moment": "\u6700\u60F3\u8BB0\u5F55\u7684\u77AC\u95F4",
    "composer.empty": "\u5148\u5199\u4E0B\u4E00\u70B9\u5185\u5BB9\uFF0C\u518D\u6536\u8FDB\u4ECA\u5929\u3002",
    "composer.saveFailed": "\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002",
    "composer.longformNeedsBody": "\u5148\u5199\u4E0B\u6B63\u6587\uFF0C\u518D\u521B\u5EFA\u957F\u6587\u3002",
    "relation.title": "\u5173\u8054\u8BE6\u60C5",
    "relation.longform": "\u957F\u6587 \xB7 \u5173\u8054\u8BE6\u60C5",
    "relation.entry": "\u8BB0\u5F55 \xB7 \u5173\u8054\u8BE6\u60C5",
    "relation.summary": "\u5F15\u7528 {outgoing} \u6761 \xB7 \u88AB {incoming} \u6761\u5F15\u7528",
    "relation.empty": "\u6682\u65E0\u5173\u8054\u8BB0\u5F55\u3002\u53EF\u5728\u8F93\u5165\u6846\u4E2D\u4F7F\u7528\u201C\u5173\u8054\u201D\u52A0\u5165\u5F15\u7528\u3002",
    "relation.imageOnly": "\uFF08\u4EC5\u5305\u542B\u56FE\u7247\u6216\u5F15\u7528\uFF09",
    "relation.outgoingTitle": "\u8FD9\u6761\u8BB0\u5F55\u5F15\u7528\u4E86",
    "relation.outgoing": "\u51FA\u94FE",
    "relation.openTarget": "\u67E5\u770B\u5173\u8054\u76EE\u6807",
    "relation.close": "\u5173\u95ED\u5173\u8054\u8BE6\u60C5",
    "relationPicker.title": "\u5173\u8054\u5176\u4ED6\u8BB0\u5F55",
    "relationPicker.desc": "\u9009\u62E9\u4E00\u6761\u8BB0\u5F55\uFF0CInkprint \u4F1A\u81EA\u52A8\u63D2\u5165 Obsidian block link\u3002",
    "relationPicker.search": "\u641C\u7D22\u65E5\u671F\u3001\u6B63\u6587\u6216\u957F\u6587\u6807\u9898",
    "relationPicker.empty": "\u6CA1\u6709\u627E\u5230\u53EF\u5173\u8054\u7684\u8BB0\u5F55\u3002",
    "relationPicker.daily": "Daily \u8BB0\u5F55",
    "relationPicker.longform": "\u957F\u6587",
    "futureTask.title": "\u672A\u6765\u5F85\u529E",
    "futureTask.desc": "\u5199\u4E0B\u8981\u505A\u7684\u4E8B\uFF0C\u518D\u9009\u4E00\u4E2A\u65E5\u671F\u3002\u5230\u90A3\u5929\u5B83\u4F1A\u91CD\u65B0\u51FA\u73B0\u3002",
    "futureTask.content": "\u4EFB\u52A1\u5185\u5BB9\uFF08\u53EF\u7A0D\u540E\u586B\u5199\uFF09",
    "futureTask.placeholder": "\u6BD4\u5982\uFF1A\u8BFB\u5B8C\u300A\u671D\u82B1\u5915\u62FE\u300B",
    "futureTask.add7": "7 \u5929\u540E",
    "futureTask.add30": "30 \u5929\u540E",
    "futureTask.previousMonth": "\u4E0A\u4E2A\u6708",
    "futureTask.nextMonth": "\u4E0B\u4E2A\u6708",
    "search.title": "\u641C\u7D22",
    "search.desc": "\u641C\u7D22\u65E5\u8BB0\u3001\u957F\u6587\u548C\u6807\u7B7E\u3002",
    "search.placeholder": "\u8F93\u5165\u6B63\u6587\u3001\u4E66\u540D\u6216\u6807\u7B7E",
    "search.aria": "\u641C\u7D22\u65E5\u8BB0\u548C\u957F\u6587",
    "search.longform": "\u957F\u6587 \xB7 {title}",
    "tag.title": "\u6807\u7B7E",
    "tag.desc": "\u6807\u7B7E\u5C31\u662F\u5185\u5BB9\u5165\u53E3\uFF0C\u70B9\u51FB\u4E00\u4E2A\u6807\u7B7E\u5373\u53EF\u56DE\u770B\u5168\u90E8\u76F8\u5173\u8BB0\u5F55\u3002",
    "tag.records": "\u6807\u7B7E\u8BB0\u5F55",
    "tag.empty": "\u8FD8\u6CA1\u6709\u6807\u7B7E\u3002",
    "tag.noMatches": "\u6CA1\u6709\u5339\u914D\u8BB0\u5F55\u3002",
    "stats.title": "\u7EDF\u8BA1",
    "stats.desc": "\u8BB0\u5F55\u7EDF\u8BA1\u5B8C\u5168\u6765\u81EA Daily Markdown\u3002",
    "stats.allNotes": "\u5168\u90E8\u7B14\u8BB0",
    "stats.allWords": "\u5168\u90E8\u5B57\u6570",
    "stats.activeDays": "\u8BB0\u5F55\u5929\u6570",
    "stats.week": "\u5468",
    "stats.month": "\u6708",
    "stats.year": "\u5E74",
    "stats.weekTitle": "\u672C\u5468\u8BB0\u5F55",
    "stats.yearTitle": "{year} \u5E74",
    "stats.count": "{count} \u6761",
    "stats.overview": "\u6982\u89C8",
    "stats.tags": "\u5E38\u7528\u6807\u7B7E",
    "stats.tagCount": "\u6807\u7B7E",
    "stats.avgWords": "\u5E73\u5747\u6BCF\u6761\u5B57\u6570",
    "stats.maxPerDay": "\u5355\u65E5\u6700\u591A",
    "stats.chartAria": "\u8BB0\u5F55\u6570\u91CF\u8D8B\u52BF",
    "tasks.title": "\u672A\u6765\u5F85\u529E",
    "tasks.desc": "\u65B0\u5EFA\u7684\u5F85\u529E\u4F1A\u5199\u5165\u4ECA\u5929\u7684 Daily\uFF0C\u5E76\u5728\u8FD9\u91CC\u7EDF\u4E00\u5B89\u6392\u3002",
    "tasks.new": "\uFF0B \u65B0\u5EFA\u5F85\u529E",
    "tasks.pending": "\u5F85\u5B8C\u6210",
    "tasks.today": "\u4ECA\u5929",
    "tasks.tomorrow": "\u660E\u5929",
    "tasks.completion": "\u5B8C\u6210\u7387",
    "tasks.completed": "\u5DF2\u5B8C\u6210 {count}",
    "tasks.scheduled": "\u6709\u65E5\u671F {count}",
    "tasks.overdue": "\u903E\u671F {count}",
    "tasks.noOverdue": "\u65E0\u903E\u671F",
    "tasks.scheduledGroup": "\u6309\u65E5\u671F\u5B89\u6392",
    "tasks.regularGroup": "\u666E\u901A\u5F85\u529E",
    "tasks.all": "\u5168\u90E8",
    "tasks.emptyAllDone": "\u5F53\u524D\u5F85\u529E\u90FD\u5B8C\u6210\u4E86",
    "tasks.empty": "\u8FD8\u6CA1\u6709\u5F85\u529E",
    "tasks.emptyHint": "\u53EF\u4EE5\u65B0\u5EFA\u4E0B\u4E00\u4EF6\uFF0C\u4E5F\u53EF\u4EE5\u56DE\u5230\u4ECA\u5929\u7EE7\u7EED\u8BB0\u5F55\u3002",
    "tasks.emptyHintFirst": "\u4ECE\u53F3\u4E0A\u89D2\u65B0\u5EFA\u4E00\u4EF6\uFF0C\u6216\u56DE\u5230\u4ECA\u5929\u7EE7\u7EED\u8BB0\u5F55\u3002",
    "tasks.scheduledEmpty": "\u8FD8\u6CA1\u6709\u5B89\u6392\u5230\u5177\u4F53\u65E5\u671F\u7684\u5F85\u529E\u3002",
    "tasks.regularEmpty": "\u6CA1\u6709\u672A\u5F52\u671F\u7684\u5F85\u529E\u3002",
    "tasks.task": "\u5F85\u529E",
    "tasks.taskPlaceholder": "\u6BD4\u5982\uFF1A\u8BFB\u5B8C\u300A\u671D\u82B1\u5915\u62FE\u300B",
    "tasks.dateOptional": "\u5B89\u6392\u65E5\u671F\uFF08\u53EF\u9009\uFF09",
    "tasks.create": "\u521B\u5EFA\u5F85\u529E",
    "tasks.needsContent": "\u5148\u5199\u4E0B\u5F85\u529E\u5185\u5BB9\u3002",
    "tasks.created": "\u5F85\u529E\u5DF2\u521B\u5EFA\u3002",
    "tasks.updateFailed": "\u66F4\u65B0\u5F85\u529E\u5931\u8D25\u3002",
    "tasks.added7": "7 \u5929\u540E",
    "tasks.add30": "30 \u5929\u540E",
    "tasks.recordedOn": "\u8BB0\u5F55\u4E8E {date}",
    "tasks.scheduledOn": "\u5B89\u6392\u4E8E {date} \xB7 \u8BB0\u5F55\u4E8E {date2}",
    "vault.title": "\u6587\u4EF6\u603B\u89C8",
    "vault.desc": "\u6309 Vault \u7684\u6587\u4EF6\u5939\u5C42\u7EA7\u6D4F\u89C8\u3001\u7BA1\u7406\u548C\u65B0\u5EFA Markdown\u3002",
    "vault.folder": "\u6587\u4EF6\u5939",
    "vault.template": "Template",
    "vault.newNote": "\uFF0B \u65B0\u5EFA\u7B14\u8BB0",
    "vault.rename": "\u91CD\u547D\u540D",
    "vault.usesTemplate": "\u6B64\u6587\u4EF6\u5939\u4F7F\u7528\u6A21\u677F",
    "vault.markdown": "Markdown",
    "vault.emptyFolder": "\u8FD9\u4E2A\u6587\u4EF6\u5939\u91CC\u8FD8\u6CA1\u6709 Markdown \u6587\u4EF6\u3002",
    "vault.updated": "\u66F4\u65B0\u4E8E {date}",
    "vault.renamed": "\u6587\u4EF6\u5939\u5DF2\u91CD\u547D\u540D\u3002",
    "vault.renameTitle": "\u91CD\u547D\u540D\u6587\u4EF6\u5939",
    "vault.newFolderName": "\u65B0\u6587\u4EF6\u5939\u540D\u79F0",
    "vault.renameEmpty": "\u6587\u4EF6\u5939\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A\u3002",
    "vault.renameFailed": "\u91CD\u547D\u540D\u5931\u8D25\u3002",
    "vault.deleted": "\u5DF2\u4EA4\u7ED9 Obsidian \u79FB\u5165\u56DE\u6536\u7AD9\u3002",
    "vault.deleteFailed": "\u79FB\u5165\u56DE\u6536\u7AD9\u5931\u8D25\u3002",
    "longform.title": "\u521B\u5EFA\u957F\u6587",
    "longform.desc": "\u6B63\u6587\u4F1A\u8FC1\u5165\u72EC\u7ACB Markdown\uFF0C\u4ECA\u5929\u7684 Daily \u53EA\u4FDD\u7559\u6458\u8981\u548C\u8FD4\u56DE\u5165\u53E3\u3002",
    "longform.titleLabel": "\u6807\u9898",
    "longform.titlePlaceholder": "\u957F\u6587\u6807\u9898",
    "longform.folder": "\u4FDD\u5B58\u5230",
    "longform.folderAria": "\u957F\u6587\u4FDD\u5B58\u76EE\u5F55",
    "longform.root": "Vault \u6839\u76EE\u5F55",
    "longform.noTemplate": "\u8FD9\u4E2A\u6587\u4EF6\u5939\u6CA1\u6709 Template.md\u3002",
    "longform.templateDetected": "\u68C0\u6D4B\u5230\u6A21\u677F",
    "longform.templateUses": "\u4F1A\u5957\u7528\u6A21\u677F\uFF1A{path}",
    "longform.create": "\u521B\u5EFA\u957F\u6587\u5E76\u4FDD\u7559\u5165\u53E3",
    "longform.needsTitle": "\u8BF7\u5148\u586B\u5199\u957F\u6587\u6807\u9898\u3002",
    "longform.failed": "\u521B\u5EFA\u957F\u6587\u5931\u8D25\u3002",
    "share.title": "\u5206\u4EAB\u5361\u5DF2\u751F\u6210",
    "share.modalDesc": "\u628A\u503C\u5F97\u7559\u4E0B\u7684\u4E00\u53E5\u8BDD\uFF0C\u505A\u6210\u4E00\u5F20\u6709\u6027\u683C\u7684\u5C0F\u5361\u7247\u3002",
    "share.alt": "Inkprint \u624B\u5199\u65E5\u5E38\u5206\u4EAB\u5361",
    "share.open": "\u5728 Obsidian \u4E2D\u6253\u5F00",
    "share.editedAt": "\u7F16\u8F91\u4E8E {time}",
    "share.eyebrow": "INKPRINT \xB7 \u624B\u5199\u65E5\u5E38",
    "share.manifesto": "AI \u5199\u7684\u662F AI \u7684\uFF0C\u6211\u5199\u7684\u624D\u662F\u6211\u7684\u3002",
    "share.badge": "\u6211\u5199\u7684",
    "share.humanNote": "\u7531\u6211\u4EB2\u624B\u5199\u4E0B\uFF0C\u4E0D\u662F\u751F\u6210\u7684\u3002",
    "share.image": "\u56FE\u7247\uFF1A{name}",
    "share.attachment": "\u9644\u4EF6\uFF1A{name}",
    "share.blank": "\uFF08\u7A7A\u767D\u8BB0\u5F55\uFF09",
    "composer.toggleTaskDone": "\u5B8C\u6210\u5F85\u529E",
    "composer.toggleTaskUndo": "\u53D6\u6D88\u5B8C\u6210\u5F85\u529E",
    "error.emptyEntry": "\u8BB0\u5F55\u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A\u3002",
    "error.dailyMissing": "\u627E\u4E0D\u5230\u8FD9\u4E00\u5929\u7684\u65E5\u8BB0\u6587\u4EF6\u3002",
    "error.entryMissing": "\u627E\u4E0D\u5230\u8981\u7F16\u8F91\u7684 Daily \u8BB0\u5F55\u3002",
    "error.legacyReadOnly": "\u8FD9\u6761\u8BB0\u5F55\u6765\u81EA\u65E7\u683C\u5F0F\u65E5\u8BB0\uFF0C\u6682\u4E0D\u652F\u6301\u539F\u4F4D\u7F16\u8F91\u3002",
    "error.entryReload": "\u66F4\u65B0\u8BB0\u5F55\u540E\u65E0\u6CD5\u91CD\u65B0\u8BFB\u53D6\u8BE5\u8BB0\u5F55\u3002",
    "error.checkboxFileMissing": "\u5F53\u524D\u65E5\u671F\u7684 Markdown \u6587\u4EF6\u4E0D\u5B58\u5728\u3002",
    "error.checkboxMoved": "Checkbox \u5DF2\u79FB\u52A8\uFF0C\u8BF7\u5237\u65B0\u540E\u518D\u8BD5\u3002",
    "error.shareUnavailable": "\u5F53\u524D\u73AF\u5883\u65E0\u6CD5\u751F\u6210\u5206\u4EAB\u56FE\u7247\u3002",
    "error.shareCreate": "\u751F\u6210\u5206\u4EAB\u56FE\u7247\u5931\u8D25\u3002",
    "vault.folderAria": "\u6587\u4EF6\u5939",
    "vault.folderContentAria": "{name} \u7684\u5185\u5BB9",
    "vault.root": "Vault \u6839\u76EE\u5F55",
    "vault.renameRoot": "Vault \u6839\u76EE\u5F55\u4E0D\u80FD\u91CD\u547D\u540D\u3002",
    "vault.nameExists": "\u540C\u540D\u6587\u4EF6\u5939\u6216\u6587\u4EF6\u5DF2\u5B58\u5728\u3002",
    "vault.uniqueNameFailed": "\u65E0\u6CD5\u521B\u5EFA\u552F\u4E00\u6587\u4EF6\u540D\u3002",
    "vault.unnamed": "\u672A\u547D\u540D",
    "settings.language": "\u8BED\u8A00",
    "settings.languageDesc": "\u8DDF\u968F Obsidian\uFF0C\u6216\u5F3A\u5236\u4F7F\u7528\u4E2D\u6587/English\u3002",
    "settings.auto": "\u8DDF\u968F Obsidian",
    "settings.zh": "\u4E2D\u6587",
    "settings.en": "English",
    "settings.group.storage": "\u5B58\u50A8",
    "settings.dailyFolder": "\u65E5\u8BB0\u76EE\u5F55",
    "settings.dailyFolderDesc": "Daily Notes \u4F7F\u7528\u7684\u76EE\u5F55\u3002",
    "settings.dailyHeading": "\u65E5\u8BB0\u5199\u5165\u6807\u9898",
    "settings.dailyHeadingDesc": "\u4F8B\u5982\uFF1A## \u8BB0\u5F55",
    "settings.dailyTemplate": "\u65E5\u8BB0\u6A21\u677F",
    "settings.dailyTemplateDesc": "Template/Daily.md\uFF0C\u53EF\u4E3A\u7A7A\u3002",
    "settings.templatesFolder": "\u6A21\u677F\u76EE\u5F55",
    "settings.templatesFolderDesc": "\u65E5\u8BB0\u548C\u957F\u6587\u6A21\u677F\u6240\u5728\u7684\u76EE\u5F55\u3002",
    "settings.booksFolder": "\u4E66\u7C4D\u76EE\u5F55",
    "settings.booksFolderDesc": "\u9884\u7559\u7684\u4E66\u7C4D\u6587\u4EF6\u4F4D\u7F6E\u3002",
    "settings.longformFolder": "\u957F\u6587\u76EE\u5F55",
    "settings.longformFolderDesc": "\u72EC\u7ACB\u957F\u6587\u7684\u9ED8\u8BA4\u76EE\u5F55\u3002",
    "settings.writing": "\u5199\u4F5C",
    "settings.recognizeLegacy": "\u8BC6\u522B\u65E7\u65E5\u8BB0\u683C\u5F0F",
    "settings.recognizeLegacyDesc": "\u81EA\u52A8\u8BFB\u53D6 Thino\u3001Knomo \u7B49\u63D2\u4EF6\u7559\u4E0B\u7684 - HH:mm\u3001- HH:mm:ss \u548C - [ ] HH:mm \u8BB0\u5F55\uFF1B\u53EA\u8BFB\u89E3\u6790\uFF0C\u4E0D\u6539\u5199\u539F\u6587\u4EF6\u3002",
    "settings.keepFocus": "\u4FDD\u5B58\u540E\u4FDD\u7559\u7126\u70B9",
    "settings.keepFocusDesc": "\u4FDD\u5B58\u4E00\u6761\u8BB0\u5F55\u540E\uFF0C\u7EE7\u7EED\u5728\u5F53\u524D\u8F93\u5165\u6846\u91CC\u5199\u3002",
    "settings.composerTags": "\u8F93\u5165\u6846\u5FEB\u6377\u6807\u7B7E",
    "settings.composerTagsDesc": "\u6BCF\u884C\u4E00\u4E2A\u6807\u7B7E\u3002\u7559\u7A7A\u65F6\u6062\u590D\u9ED8\u8BA4\uFF1A{tags}\u3002",
    "settings.calendar": "\u65E5\u5386",
    "settings.weekStart": "\u6BCF\u5468\u8D77\u59CB\u65E5",
    "settings.weekStartDesc": "\u65E5\u5386\u6309\u6B64\u8BBE\u7F6E\u6392\u5217\u3002",
    "settings.monday": "\u5468\u4E00",
    "settings.sunday": "\u5468\u65E5",
    "settings.shareCard": "\u5206\u4EAB\u5361",
    "settings.shareCardStyle": "\u5206\u4EAB\u5361\u98CE\u683C",
    "settings.shareCardStyleDesc": "\u9ED8\u8BA4\u662F\u4FCF\u76AE\u58A8\u6EF4\uFF1B\u8F7B\u67D4\u7EBF\u6761\u51CF\u5C11\u89D2\u8272\u52A8\u4F5C\uFF1B\u6781\u7B80\u6587\u5B57\u4F1A\u79FB\u9664\u63D2\u753B\u548C\u6D82\u9E26\u3002",
    "settings.shareStylePlayful": "\u4FCF\u76AE\u58A8\u6EF4",
    "settings.shareStyleMinimal": "\u8F7B\u67D4\u7EBF\u6761",
    "settings.shareStyleClean": "\u6781\u7B80\u6587\u5B57",
    "settings.shareMascotEnabled": "\u663E\u793A\u5C0F\u58A8\u6EF4",
    "settings.shareMascotEnabledDesc": "\u5173\u95ED\u540E\u4F1A\u79FB\u9664\u5C0F\u58A8\u6EF4\u89D2\u8272\uFF0C\u4F46\u4FDD\u7559\u6240\u9009\u7EB8\u5F20\u98CE\u683C\u3001\u5E95\u90E8\u7F72\u540D\u4E0E\u4E8C\u7EF4\u7801\u3002",
    "settings.shareFooterText": "\u5E95\u90E8\u7F72\u540D\u6587\u6848",
    "settings.shareFooterTextDesc": "\u7559\u7A7A\u4F7F\u7528\u9ED8\u8BA4\u5BA3\u8A00\uFF1AAI \u5199\u7684\u662F AI \u7684\uFF0C\u6211\u5199\u7684\u624D\u662F\u6211\u7684\u3002\u6700\u591A 120 \u5B57\u3002",
    "settings.shareQrEnabled": "\u663E\u793A\u4E8C\u7EF4\u7801",
    "settings.shareQrEnabledDesc": "\u4E8C\u7EF4\u7801\u5728\u672C\u5730\u751F\u6210\uFF0C\u4E0D\u4F1A\u8BBF\u95EE\u7F51\u7EDC\u3002",
    "settings.shareQrUrl": "\u4E8C\u7EF4\u7801\u94FE\u63A5",
    "settings.shareQrUrlDesc": "\u9ED8\u8BA4\u6307\u5411 Inkprint \u4ED3\u5E93\uFF1B\u53D1\u5E03\u540E\u53EF\u6539\u6210 Obsidian \u63D2\u4EF6\u5E02\u573A\u5730\u5740\u6216\u4EFB\u610F\u81EA\u5B9A\u4E49\u94FE\u63A5\u3002",
    "settings.appearance": "\u5916\u89C2",
    "settings.reduceTransparency": "\u51CF\u5C11\u900F\u660E\u6548\u679C",
    "settings.reduceTransparencyDesc": "\u79FB\u52A8\u7AEF\u5BFC\u822A\u3001\u62BD\u5C49\u548C\u5173\u8054\u8BE6\u60C5\u4F7F\u7528\u5B9E\u8272\u80CC\u666F\u3002",
    "settings.advanced": "\u9AD8\u7EA7",
    "settings.reloadView": "\u91CD\u65B0\u8F7D\u5165\u89C6\u56FE",
    "settings.reloadViewDesc": "\u8BBE\u7F6E\u4FEE\u6539\u540E\u53EF\u8BA9\u5DF2\u6253\u5F00\u7684 Inkprint \u89C6\u56FE\u91CD\u65B0\u8BFB\u53D6\u914D\u7F6E\u3002",
    "settings.reloaded": "Inkprint \u89C6\u56FE\u5DF2\u91CD\u65B0\u8F7D\u5165\u3002"
  };

  // src/i18n/index.ts
  var selectedLanguage = "auto";
  function t(key, variables) {
    const table = resolveLanguage() === "zh" ? zh : en;
    let value = table[key] ?? en[key] ?? key;
    Object.entries(variables ?? {}).forEach(([name, replacement]) => {
      value = value.split(`{${name}}`).join(String(replacement));
    });
    return value;
  }
  function resolveLanguage() {
    if (selectedLanguage !== "auto") return selectedLanguage;
    return getLanguage().toLowerCase().startsWith("zh") ? "zh" : "en";
  }

  // src/services/ShareImageService.ts
  var WIDTH = 720;
  var CARD_X = 34;
  var CARD_Y = 34;
  var CARD_WIDTH = WIDTH - CARD_X * 2;
  var CONTENT_X = 82;
  var CONTENT_WIDTH = 530;
  var BODY_TOP = 170;
  var BODY_LINE_HEIGHT = 45;
  var BODY_FONT = '600 29px -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';
  var TAG_FONT = '600 15px -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';
  var MANIFESTO_FONT = '650 20px -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';
  var MIN_MANIFESTO_HEIGHT = 110;
  var COLORS = {
    ink: "#20233D",
    navy: "#181C38",
    navyLight: "#252B57",
    paper: "#FFFDF5",
    paperWarm: "#FFF6E3",
    blue: "#3F59D8",
    blueLight: "#8295FF",
    coral: "#FF6F70",
    yellow: "#FFD45C",
    mint: "#80D9B8",
    lavender: "#F0EDFF",
    lavenderBorder: "#D8D0FF",
    paperBorder: "#E9DFC8",
    muted: "#716D80",
    divider: "#DCD4C3"
  };
  async function createEntryShareImage(vault2, dateKey, entry, palette, options = {}) {
    const text = toSharePlainText(entry.body, entry.tags);
    const canvas = document.createElement("canvas");
    const scale = 2;
    const context = canvas.getContext("2d");
    if (!context) throw new Error(t("error.shareUnavailable"));
    const layout = computeLayout(context, text, entry.tags, options);
    canvas.width = WIDTH * scale;
    canvas.height = layout.height * scale;
    context.scale(scale, scale);
    drawPosterBackground(context, layout.height, palette);
    drawPaperCard(context, layout.cardBottom);
    drawPaperDoodles(context, layout.style);
    drawHeader(context, dateKey, entry, layout.style, layout.showMascot);
    if (layout.style !== "clean") drawSticker(context);
    drawBody(context, layout);
    if (layout.tags.length) drawTags(context, layout);
    drawManifesto(context, layout);
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((value) => {
        if (value) resolve(value);
        else reject(new Error(t("error.shareCreate")));
      }, "image/png");
    });
    const folder = normalizePath("Attachments");
    if (!vault2.getAbstractFileByPath(folder)) await vault2.createFolder(folder);
    const safeId = entry.entryId.replace(/[^A-Za-z0-9-]/g, "-");
    const path = normalizePath(`${folder}/Inkprint-${dateKey}-${safeId}.png`);
    const existing = vault2.getFileByPath(path);
    const targetPath = existing ? normalizePath(`${folder}/Inkprint-${dateKey}-${safeId}-${Date.now()}.png`) : path;
    await vault2.createBinary(targetPath, await blob.arrayBuffer());
    return { path: targetPath };
  }
  function toSharePlainText(body, tags) {
    return stripEntryTags(body, tags).replace(/^\s*-\s+\[[ xX]\]\s*/gm, "\u2022 ").replace(
      /!\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g,
      (_match, name) => isImageAttachment(name) ? `[${t("share.image", { name })}]` : `[${t("share.attachment", { name })}]`
    ).replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, "$1").replace(
      /!\[([^\]]*)\]\(([^)]+)\)/g,
      (_match, alt, path) => isImageAttachment(path) ? `[${t("share.image", { name: alt || path })}]` : `[${t("share.attachment", { name: alt || path })}]`
    ).replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/^#{1,6}\s+/gm, "").replace(/[*_~`>]/g, "").trim();
  }
  function computeLayout(context, text, tags, options) {
    const style = options.style ?? "playful";
    const showMascot = style !== "clean" && options.showMascot !== false;
    context.font = BODY_FONT;
    const bodyLines = wrapCanvasText(context, text, CONTENT_WIDTH);
    const bodyHeight = Math.max(174, bodyLines.length * BODY_LINE_HEIGHT);
    const tagTop = BODY_TOP + bodyHeight + 12;
    const tagLayout = layoutTags(context, tags, CONTENT_WIDTH);
    const footerTop = BODY_TOP + bodyHeight + (tagLayout.tags.length ? tagLayout.height + 26 : 24);
    const manifestoY = footerTop + 18;
    const qr = options.qrUrl?.trim() ? createQrDrawing(options.qrUrl.trim()) : null;
    context.font = MANIFESTO_FONT;
    const manifestoLines = wrapCanvasText(
      context,
      options.footerText?.trim() || t("share.manifesto"),
      !showMascot ? qr ? 390 : 556 : qr ? 330 : 450
    ).slice(0, 6);
    const noteTop = 22 + manifestoLines.length * 25 + 10;
    const manifestoHeight = Math.max(
      MIN_MANIFESTO_HEIGHT,
      noteTop + 27,
      qr ? qr.size + 36 : 0
    );
    const cardBottom = manifestoY + manifestoHeight + 42;
    const height = cardBottom + CARD_Y;
    return {
      height,
      bodyLines,
      bodyHeight,
      tagTop,
      tags: tagLayout.tags,
      tagsHeight: tagLayout.height,
      footerTop,
      manifestoY,
      manifestoHeight,
      manifestoLines,
      qr,
      style,
      showMascot,
      cardBottom
    };
  }
  function createQrMatrix(value) {
    const qr = (0, import_qrcode_generator.default)(0, "L");
    qr.addData(value);
    qr.make();
    const count = qr.getModuleCount();
    return Array.from(
      { length: count },
      (_, row) => Array.from({ length: count }, (_2, column) => qr.isDark(row, column))
    );
  }
  function createQrDrawing(value) {
    try {
      const matrix = createQrMatrix(value);
      const count = matrix.length;
      const moduleSize = Math.max(1, Math.floor(82 / count));
      return {
        matrix,
        moduleSize,
        size: count * moduleSize
      };
    } catch {
      return null;
    }
  }
  function drawPosterBackground(context, height, palette) {
    const gradient = context.createLinearGradient(0, 0, WIDTH, height);
    gradient.addColorStop(0, COLORS.navyLight);
    gradient.addColorStop(1, COLORS.navy);
    context.fillStyle = gradient;
    context.fillRect(0, 0, WIDTH, height);
    context.save();
    context.fillStyle = "#FFFFFF";
    context.globalAlpha = 0.055;
    for (let y = 16; y < height; y += 28) {
      const offset = Math.floor(y / 28) % 2 === 0 ? 0 : 14;
      for (let x = 10 + offset; x < WIDTH; x += 28) {
        context.beginPath();
        context.arc(x, y, 1.15, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.restore();
    context.save();
    context.globalAlpha = 0.13;
    context.fillStyle = palette.accent;
    context.beginPath();
    context.arc(WIDTH - 28, -12, 230, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
  function drawPaperCard(context, cardBottom) {
    const height = cardBottom - CARD_Y;
    context.save();
    context.shadowColor = "rgba(4, 8, 30, 0.38)";
    context.shadowBlur = 32;
    context.shadowOffsetY = 16;
    drawRoundedRect(context, CARD_X, CARD_Y, CARD_WIDTH, height, 36);
    context.fillStyle = COLORS.paper;
    context.fill();
    context.restore();
    const paper = context.createLinearGradient(
      CARD_X,
      CARD_Y,
      CARD_X + CARD_WIDTH,
      cardBottom
    );
    paper.addColorStop(0, COLORS.paper);
    paper.addColorStop(1, COLORS.paperWarm);
    drawRoundedRect(context, CARD_X, CARD_Y, CARD_WIDTH, height, 36);
    context.fillStyle = paper;
    context.fill();
    context.strokeStyle = COLORS.paperBorder;
    context.lineWidth = 1.5;
    context.stroke();
    context.save();
    context.globalAlpha = 0.035;
    context.fillStyle = COLORS.ink;
    for (let y = CARD_Y + 18; y < cardBottom - 12; y += 12) {
      context.fillRect(CARD_X + 14, y, CARD_WIDTH - 28, 1);
    }
    context.restore();
  }
  function drawPaperDoodles(context, style) {
    if (style === "clean") return;
    context.save();
    context.strokeStyle = COLORS.blue;
    context.lineWidth = style === "playful" ? 2.8 : 2;
    context.lineCap = "round";
    context.globalAlpha = style === "playful" ? 0.58 : 0.3;
    context.setLineDash(style === "playful" ? [2, 8] : [1, 10]);
    context.beginPath();
    context.moveTo(652, 196);
    context.bezierCurveTo(674, 232, 632, 256, 652, 288);
    context.bezierCurveTo(672, 320, 632, 340, 651, 374);
    context.stroke();
    context.restore();
    if (style === "playful") {
      drawSparkle(context, 649, 184, 7, COLORS.yellow, 0.95);
      drawSparkle(context, 658, 392, 6, COLORS.coral, 0.9);
      drawSparkle(context, 632, 286, 4, COLORS.blueLight, 0.9);
    }
  }
  function drawHeader(context, dateKey, entry, style, showMascot) {
    if (showMascot) {
      drawMascot(
        context,
        83,
        85,
        style === "playful" ? 0.38 : 0.34,
        style === "playful"
      );
    }
    const brandX = showMascot ? 118 : CONTENT_X;
    context.fillStyle = COLORS.ink;
    context.font = '750 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    context.textBaseline = "alphabetic";
    context.fillText("Inkprint", brandX, 86);
    context.fillStyle = COLORS.muted;
    context.font = '650 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    context.fillText(t("share.eyebrow"), brandX + 1, 101);
    const time = entry.createdAt.match(/T(\d{2}:\d{2})/)?.[1] ?? "";
    const editedTime = entry.editedAt?.match(/T(\d{2}:\d{2})/)?.[1] ?? "";
    const label = `${dateKey}${time ? ` \xB7 ${time}` : ""}${editedTime ? ` \xB7 ${t("share.editedAt", { time: editedTime })}` : ""}`;
    context.font = '600 14px -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';
    const pillWidth = Math.max(132, context.measureText(label).width + 44);
    drawRoundedRect(context, CONTENT_X, 120, pillWidth, 30, 15);
    context.fillStyle = "#EEF1FF";
    context.fill();
    context.strokeStyle = "#D5DCFF";
    context.lineWidth = 1;
    context.stroke();
    context.beginPath();
    context.arc(CONTENT_X + 14, 135, 4, 0, Math.PI * 2);
    context.fillStyle = COLORS.blue;
    context.fill();
    context.fillStyle = COLORS.ink;
    context.textBaseline = "middle";
    context.fillText(label, CONTENT_X + 27, 136);
    context.textBaseline = "alphabetic";
  }
  function drawSticker(context) {
    context.save();
    context.translate(604, 73);
    context.rotate(-0.1);
    context.shadowColor = "rgba(10, 12, 36, 0.22)";
    context.shadowBlur = 10;
    context.shadowOffsetY = 4;
    drawRoundedRect(context, -52, -23, 104, 46, 17);
    context.fillStyle = COLORS.coral;
    context.fill();
    context.shadowColor = "transparent";
    context.strokeStyle = "#FFF5EC";
    context.lineWidth = 2.5;
    context.stroke();
    context.fillStyle = "#FFFFFF";
    context.font = '750 16px -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(t("share.badge"), 0, 1);
    context.restore();
  }
  function drawBody(context, layout) {
    context.fillStyle = COLORS.blue;
    context.globalAlpha = 0.18;
    context.font = '700 88px Georgia, "Times New Roman", serif';
    context.fillText("\u201C", 68, BODY_TOP + 48);
    context.globalAlpha = 1;
    context.fillStyle = COLORS.ink;
    context.font = BODY_FONT;
    context.textAlign = "left";
    context.textBaseline = "top";
    layout.bodyLines.forEach((line, index) => {
      context.fillText(line, CONTENT_X, BODY_TOP + index * BODY_LINE_HEIGHT);
    });
    context.textBaseline = "alphabetic";
  }
  function layoutTags(context, tags, maxWidth) {
    if (!tags.length) return { tags: [], height: 0 };
    context.font = TAG_FONT;
    const pills = [];
    let x = 0;
    let y = 0;
    const height = 32;
    const gap = 8;
    for (const tag of tags) {
      const text = `#${tag}`;
      const width = Math.max(52, context.measureText(text).width + 24);
      if (x > 0 && x + width > maxWidth) {
        x = 0;
        y += height + 8;
      }
      pills.push({ text, x, y, width });
      x += width + gap;
    }
    return { tags: pills, height: y + height };
  }
  function drawTags(context, layout) {
    const fills = ["#FFE3E2", "#FFF0BE", "#DDF7EE", "#E5EAFF"];
    const strokes = ["#F4B7B8", "#E8CF78", "#A9DDCC", "#BCC8FF"];
    context.font = TAG_FONT;
    context.textBaseline = "middle";
    layout.tags.forEach((tag, index) => {
      const x = CONTENT_X + tag.x;
      const y = layout.tagTop + tag.y;
      drawRoundedRect(context, x, y, tag.width, 32, 16);
      context.fillStyle = fills[index % fills.length];
      context.fill();
      context.strokeStyle = strokes[index % strokes.length];
      context.lineWidth = 1;
      context.stroke();
      context.fillStyle = COLORS.ink;
      context.textAlign = "center";
      context.fillText(tag.text, x + tag.width / 2, y + 17);
    });
    context.textAlign = "left";
    context.textBaseline = "alphabetic";
  }
  function drawManifesto(context, layout) {
    context.save();
    context.strokeStyle = COLORS.divider;
    context.lineWidth = 1.5;
    context.setLineDash([3, 7]);
    context.beginPath();
    context.moveTo(CONTENT_X, layout.footerTop);
    context.lineTo(WIDTH - CONTENT_X, layout.footerTop);
    context.stroke();
    context.restore();
    const x = 62;
    const y = layout.manifestoY;
    const width = WIDTH - x * 2;
    const height = layout.manifestoHeight;
    if (layout.style !== "clean") {
      drawFooterWash(context, x, y, width, height, layout.style);
    }
    if (layout.style === "playful") {
      drawFooterTrail(
        context,
        x,
        y,
        width,
        height,
        layout.qr,
        layout.showMascot
      );
    }
    const mascotScale = layout.style === "playful" ? Math.max(0.72, Math.min(0.94, height / 142)) : Math.max(0.64, Math.min(0.8, height / 160));
    const mascotY = y + height / 2 + 1;
    if (layout.showMascot) {
      if (layout.style === "playful") drawMotionLines(context, 75, mascotY);
      drawMascot(
        context,
        124,
        mascotY,
        mascotScale,
        layout.style === "playful"
      );
    }
    if (layout.style === "playful") {
      if (layout.showMascot) drawBounceMarks(context, 124, y + 17);
      drawSparkle(
        context,
        layout.showMascot ? 166 : CONTENT_X + 4,
        y + 25,
        5,
        COLORS.yellow,
        1
      );
      drawSparkle(context, 74, y + height - 22, 4.5, COLORS.coral, 0.9);
    }
    const textX = layout.showMascot ? 190 : CONTENT_X;
    const startY = y + 22;
    context.fillStyle = COLORS.ink;
    context.font = MANIFESTO_FONT;
    context.textBaseline = "top";
    layout.manifestoLines.forEach((line, index) => {
      context.fillText(line, textX, startY + index * 25);
    });
    const noteY = startY + layout.manifestoLines.length * 25 + 11;
    context.beginPath();
    context.arc(textX + 5, noteY + 7, 3.5, 0, Math.PI * 2);
    context.fillStyle = COLORS.coral;
    context.fill();
    context.fillStyle = COLORS.muted;
    context.font = '600 12px -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';
    context.fillText(t("share.humanNote"), textX + 15, noteY);
    if (layout.qr) {
      const tileSize = layout.qr.size + 12;
      drawQrCode(
        context,
        x + width - 14 - tileSize,
        y + (height - tileSize) / 2,
        layout.qr
      );
    }
    context.textBaseline = "alphabetic";
  }
  function drawFooterWash(context, x, y, width, height, style) {
    context.save();
    context.globalAlpha = style === "playful" ? 0.62 : 0.34;
    const gradient = context.createLinearGradient(x, y, x + width, y + height);
    gradient.addColorStop(0, "#ECE8FF");
    gradient.addColorStop(0.62, "#F4EEFF");
    gradient.addColorStop(1, "#FFF0E4");
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(x + 34, y + 12);
    context.bezierCurveTo(x + width * 0.28, y - 4, x + width * 0.62, y + 8, x + width - 30, y + 15);
    context.bezierCurveTo(x + width + 8, y + height * 0.48, x + width - 16, y + height - 8, x + width - 44, y + height - 4);
    context.bezierCurveTo(x + width * 0.6, y + height + 8, x + width * 0.24, y + height - 2, x + 32, y + height - 8);
    context.bezierCurveTo(x - 8, y + height * 0.58, x - 4, y + 28, x + 34, y + 12);
    context.closePath();
    context.fill();
    context.restore();
  }
  function drawFooterTrail(context, x, y, width, height, qr, showMascot) {
    const tileSize = qr ? qr.size + 12 : 0;
    const targetX = qr ? x + width - 14 - tileSize - 7 : x + width - 34;
    const targetY = y + height / 2 + 4;
    context.save();
    context.strokeStyle = COLORS.blue;
    context.globalAlpha = 0.45;
    context.lineWidth = 2.2;
    context.lineCap = "round";
    context.setLineDash([1, 7]);
    context.beginPath();
    const startX = showMascot ? 164 : CONTENT_X + 4;
    context.moveTo(startX, y + height - 15);
    context.bezierCurveTo(
      x + width * 0.42,
      y + height + 3,
      x + width * 0.68,
      y + height - 10,
      targetX,
      targetY
    );
    context.stroke();
    context.restore();
    if (!showMascot) {
      context.beginPath();
      context.arc(startX, y + height - 15, 3.2, 0, Math.PI * 2);
      context.fillStyle = COLORS.blue;
      context.fill();
    }
    drawSparkle(context, targetX + 1, targetY, 4.2, COLORS.coral, 0.9);
  }
  function drawBounceMarks(context, cx, y) {
    context.save();
    context.strokeStyle = COLORS.blue;
    context.globalAlpha = 0.52;
    context.lineWidth = 2.2;
    context.lineCap = "round";
    context.beginPath();
    context.arc(cx - 15, y + 8, 9, Math.PI * 1.1, Math.PI * 1.72);
    context.stroke();
    context.beginPath();
    context.arc(cx + 14, y + 6, 10, Math.PI * 1.3, Math.PI * 1.92);
    context.stroke();
    context.restore();
  }
  function drawQrCode(context, x, y, qr) {
    const tileSize = qr.size + 12;
    drawRoundedRect(context, x, y, tileSize, tileSize, 12);
    context.fillStyle = "#FFFDF7";
    context.fill();
    drawRoundedRect(context, x, y, tileSize, tileSize, 12);
    context.strokeStyle = "#BFC9FF";
    context.lineWidth = 1.3;
    context.stroke();
    context.fillStyle = COLORS.ink;
    const offset = 6;
    qr.matrix.forEach((row, rowIndex) => {
      row.forEach((dark, columnIndex) => {
        if (!dark) return;
        context.fillRect(
          x + offset + columnIndex * qr.moduleSize,
          y + offset + rowIndex * qr.moduleSize,
          qr.moduleSize,
          qr.moduleSize
        );
      });
    });
  }
  function drawMotionLines(context, x, y) {
    context.save();
    context.strokeStyle = COLORS.blue;
    context.globalAlpha = 0.38;
    context.lineWidth = 2.4;
    context.lineCap = "round";
    [-18, 0, 18].forEach((offset, index) => {
      const length = [16, 22, 13][index] ?? 14;
      context.beginPath();
      context.moveTo(x, y + offset);
      context.lineTo(x + length, y + offset);
      context.stroke();
    });
    context.restore();
  }
  function drawMascot(context, cx, cy, scale, playful = false) {
    if (playful) {
      context.save();
      context.globalAlpha = 0.12;
      context.fillStyle = COLORS.ink;
      context.beginPath();
      context.ellipse(cx, cy + 49 * scale, 32 * scale, 7 * scale, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    context.save();
    context.translate(cx, cy);
    if (playful) {
      context.rotate(-0.065);
      context.translate(0, -2);
    }
    context.scale(scale, scale);
    if (playful) {
      context.fillStyle = COLORS.blue;
      context.strokeStyle = COLORS.ink;
      context.lineWidth = 2.2;
      [-16, 16].forEach((footX) => {
        context.beginPath();
        context.ellipse(footX, 43, 9, 5.5, footX < 0 ? -0.2 : 0.2, 0, Math.PI * 2);
        context.fill();
        context.stroke();
      });
    }
    context.save();
    context.translate(27, 18);
    context.rotate(playful ? -0.72 : -0.5);
    drawRoundedRect(context, -5.5, -42, 11, 45, 3);
    context.fillStyle = COLORS.yellow;
    context.fill();
    context.strokeStyle = COLORS.ink;
    context.lineWidth = 2;
    context.stroke();
    drawRoundedRect(context, -5.5, -49, 11, 10, 4);
    context.fillStyle = COLORS.coral;
    context.fill();
    context.stroke();
    context.beginPath();
    context.moveTo(-5.5, 3);
    context.lineTo(5.5, 3);
    context.lineTo(0, 15);
    context.closePath();
    context.fillStyle = "#FFE7B5";
    context.fill();
    context.stroke();
    context.restore();
    if (playful) {
      context.save();
      context.strokeStyle = COLORS.blueLight;
      context.globalAlpha = 0.62;
      context.lineWidth = 2;
      context.lineCap = "round";
      context.beginPath();
      context.arc(39, -5, 17, -1.45, -0.55);
      context.stroke();
      context.beginPath();
      context.arc(44, 1, 13, -1.25, -0.48);
      context.stroke();
      context.restore();
    }
    context.beginPath();
    context.moveTo(0, -47);
    context.bezierCurveTo(8, -31, 39, -15, 39, 8);
    context.bezierCurveTo(39, 29, 22, 42, 0, 42);
    context.bezierCurveTo(-22, 42, -39, 29, -39, 8);
    context.bezierCurveTo(-39, -15, -8, -31, 0, -47);
    context.closePath();
    context.fillStyle = COLORS.blue;
    context.fill();
    context.strokeStyle = COLORS.ink;
    context.lineWidth = 2.4;
    context.stroke();
    context.save();
    context.globalAlpha = 0.55;
    context.beginPath();
    context.ellipse(-15, -18, 9, 14, -0.35, 0, Math.PI * 2);
    context.fillStyle = COLORS.blueLight;
    context.fill();
    context.restore();
    context.strokeStyle = COLORS.ink;
    context.lineWidth = 3;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-30, 19);
    context.quadraticCurveTo(-46, playful ? 2 : 13, playful ? -50 : -49, playful ? -7 : 4);
    context.stroke();
    context.beginPath();
    context.moveTo(30, 19);
    context.quadraticCurveTo(41, 18, 39, 29);
    context.stroke();
    context.fillStyle = "#FFFFFF";
    context.beginPath();
    context.arc(-12, -3, 7.5, 0, Math.PI * 2);
    if (!playful) context.arc(14, -3, 7.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = COLORS.ink;
    context.beginPath();
    context.arc(-11, -1.5, 3.2, 0, Math.PI * 2);
    if (!playful) context.arc(15, -1.5, 3.2, 0, Math.PI * 2);
    context.fill();
    if (playful) {
      context.strokeStyle = COLORS.ink;
      context.lineWidth = 2.5;
      context.lineCap = "round";
      context.beginPath();
      context.moveTo(10, -3);
      context.quadraticCurveTo(14, -10, 19, -3);
      context.stroke();
    }
    context.save();
    context.globalAlpha = 0.42;
    context.fillStyle = COLORS.coral;
    context.beginPath();
    context.arc(-25, 12, 6, 0, Math.PI * 2);
    context.arc(27, 12, 6, 0, Math.PI * 2);
    context.fill();
    context.restore();
    context.strokeStyle = COLORS.ink;
    context.lineWidth = 2.2;
    if (playful) {
      context.fillStyle = COLORS.ink;
      context.beginPath();
      context.moveTo(-7, 12);
      context.quadraticCurveTo(1, 17, 9, 11);
      context.quadraticCurveTo(7, 25, 0, 25);
      context.quadraticCurveTo(-5, 23, -7, 12);
      context.closePath();
      context.fill();
      context.save();
      context.fillStyle = COLORS.coral;
      context.beginPath();
      context.ellipse(1, 21, 4, 2.5, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    } else {
      context.beginPath();
      context.moveTo(-5, 13);
      context.quadraticCurveTo(1, 19, 8, 12);
      context.stroke();
    }
    context.restore();
  }
  function drawSparkle(context, cx, cy, radius, color, alpha) {
    context.save();
    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(cx, cy - radius);
    context.quadraticCurveTo(cx + radius * 0.18, cy - radius * 0.18, cx + radius, cy);
    context.quadraticCurveTo(cx + radius * 0.18, cy + radius * 0.18, cx, cy + radius);
    context.quadraticCurveTo(cx - radius * 0.18, cy + radius * 0.18, cx - radius, cy);
    context.quadraticCurveTo(cx - radius * 0.18, cy - radius * 0.18, cx, cy - radius);
    context.fill();
    context.restore();
  }
  function wrapCanvasText(context, text, maxWidth) {
    const lines = [];
    for (const paragraph of text.split("\n")) {
      if (!paragraph) {
        lines.push("");
        continue;
      }
      let line = "";
      for (const character of Array.from(paragraph)) {
        const next = line + character;
        if (line && context.measureText(next).width > maxWidth) {
          lines.push(line);
          line = character.trimStart();
        } else {
          line = next;
        }
      }
      if (line) lines.push(line);
    }
    return lines.length ? lines : [t("share.blank")];
  }
  function drawRoundedRect(context, x, y, width, height, radius) {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
  }

  // ../../../../private/tmp/share-card-preview-entry.ts
  var vault = {
    getAbstractFileByPath: () => ({}),
    getFileByPath: () => null,
    createFolder: async () => void 0,
    createBinary: async (_path, data) => {
      const image = document.querySelector("#card");
      if (image) {
        image.src = URL.createObjectURL(new Blob([data], { type: "image/png" }));
      }
      return { path: "Attachments/sample.png" };
    }
  };
  void createEntryShareImage(
    vault,
    "2026-12-20",
    {
      entryId: "entry-sample",
      createdAt: "2026-12-20T10:24:00+08:00",
      body: "\u4ECA\u5929\u6CA1\u6709\u6025\u7740\u628A\u751F\u6D3B\u603B\u7ED3\u6210\u7B54\u6848\u3002\n\n\u6211\u53EA\u5199\u4E0B\uFF1A\u6162\u4E00\u70B9\uFF0C\u4E5F\u662F\u4E00\u79CD\u62B5\u8FBE\u3002",
      tags: ["\u6B64\u523B\u7684\u5FC3\u60C5", "\u624B\u5199\u65E5\u5E38"],
      blockId: "entry-sample"
    },
    {
      background: "#1d1d1f",
      surface: "#202023",
      text: "#f0eff4",
      muted: "#a8a6b0",
      accent: "#8e7ff5",
      border: "#3c3c40"
    },
    {
      footerText: "\u628A\u4ECA\u5929\uFF0C\u5199\u56DE\u7ED9\u81EA\u5DF1\u3002",
      qrUrl: "https://obsidian.md/plugins?id=inkprint",
      showMascot: new URLSearchParams(location.search).get("nomascot") !== "1"
    }
  );
})();
