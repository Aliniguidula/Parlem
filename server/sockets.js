let _io = null;
const connectedUsers = {};

function setIO(io) { _io = io; }
function getIO() { return _io; }

module.exports = { setIO, getIO, connectedUsers };
