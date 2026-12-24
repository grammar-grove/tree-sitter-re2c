/*!rules:re2c:tokens
    digit = [0-9];
//  ^ definition.variable
    number = digit+;
//           ^ reference.variable
*/

/*!use:re2c:tokens */
//          ^ reference.module
