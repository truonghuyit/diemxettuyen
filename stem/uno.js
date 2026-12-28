// Circuit Lab · giấy phép thành phần xem license.txt
(()=>{
class ArduinoGenerator extends Blockly.CodeGenerator {
    constructor(name) {
        super(name ?? 'Arduino')
        this.ORDER_ATOMIC = 0 // 0 "" ...
        this.ORDER_UNARY_POSTFIX = 1 // expr++ expr-- () [] .
        this.ORDER_UNARY_PREFIX = 2 // -expr !expr ~expr ++expr --expr
        this.ORDER_MULTIPLICATIVE = 3 // * / % ~/
        this.ORDER_ADDITIVE = 4 // + -
        this.ORDER_SHIFT = 5 // << >>
        this.ORDER_RELATIONAL = 6 // is is! >= > <= <
        this.ORDER_EQUALITY = 7 // == != === !==
        this.ORDER_BITWISE_AND = 8 // &
        this.ORDER_BITWISE_XOR = 9 // ^
        this.ORDER_BITWISE_OR = 10 // |
        this.ORDER_LOGICAL_AND = 11 // &&
        this.ORDER_LOGICAL_OR = 12 // ||
        this.ORDER_CONDITIONAL = 13 // expr ? expr : expr
        this.ORDER_ASSIGNMENT = 14 // = *= /= ~/= %= += -= <<= >>= &= ^= |=
        this.ORDER_NONE = 99 // (...)
        this.INDENT = '  '
        this.isInitialized = false
        this.PASS = ''

        this.addReservedWords(
            'setup,loop,if,else,for,switch,case,while,do,break,continue,return,goto,define,include,HIGH,LOW,INPUT,OUTPUT,INPUT_PULLUP,true,false,interger,constants,floating,point,void,bookean,char,unsigned,byte,int,short,word,long,float,double,string,String,array,static,volatile,const,sizeof'
        )
    }

    init() {
        super.init();
        // Create a dictionary of definitions to be printed before setups.
        this.definitions_ = Object.create(null)
        // Create a dictionary of setups to be printed before the code.
        this.setups_ = Object.create(null)
        this.setups_begin_ = Object.create(null)
        this.setups_end_ = Object.create(null)
        this.libs_ = Object.create(null)
        this.loops_begin_ = Object.create(null)
        this.loops_end_ = Object.create(null)
        //this.variableTypes_ = Object.create(null);//处理变量类型

        if (!this.variableDB_) {
            this.variableDB_ = new Blockly.Names(
                this.RESERVED_WORDS_
            )
        } else {
            this.variableDB_.reset()
        }
        this.isInitialized = true;
    }

    finish(code) {
        // Indent every line.
        code = '  ' + code.replace(/\n/g, '\n  ');
        code = code.replace(/\n\s+$/, '\n');
        // Convert the definitions dictionary into a list.
        var imports = [];
        var define = [];
        var definitions_var = []; //变量定义
        var definitions_fun = []; //函数定义
        //var sorted_keys=Object.keys(this.definitions_).sort();
        var sorted_keys = Object.keys(this.definitions_);
        if (sorted_keys.length) {
            for (var idx in sorted_keys) {
                var name = sorted_keys[idx];
                var def = this.definitions_[name];
                if (name.match(/^define/)) {
                    define.push(def);
                } else if (name.match(/^include/)) {
                    imports.push(def);
                } else if (def.match(/^WiFiClient/)) {
                    imports.push(def);
                } else if (name.match(/^var_declare/)) {
                    definitions_var.push(def);
                } else {
                    definitions_fun.push(def);
                }
            }
        }
        // Convert the setups dictionary into a list.
        var setups = [];
        for (let name in this.setups_) {
            setups.push(this.setups_[name]);
        }
        var setupsBegin = [], setupsEnd = [];
        for (let name in this.setups_begin_) {
            setupsBegin.push(this.setups_begin_[name]);
        }
        for (let name in this.setups_end_) {
            setupsEnd.push(this.setups_end_[name]);
        }

        for (let name in this.libs_) {
            imports.push(`#include "${name}.h"`);
        }

        var loopsBegin = [], loopsEnd = [];
        for (let name in this.loops_begin_) {
            loopsBegin.push(this.loops_begin_[name]);
        }
        for (let name in this.loops_end_) {
            loopsEnd.push(this.loops_end_[name]);
        }
        code = 'void loop() {\n'
            + (loopsBegin.length ? ('  ' + loopsBegin.join('\n  ')) : '')
            + code
            + (loopsEnd.length ? ('  ' + loopsEnd.join('\n  ')) : '')
            + '\n}';
        var allDefs = define.join('\n') + '\n' + imports.join('\n') + '\n\n'
            + definitions_var.join('\n')
            + '\n\n' + definitions_fun.join('\n')
            + '\n\nvoid setup() {\n  '
            + setupsBegin.join('\n  ') + ((setupsBegin.length && (setupsEnd.length || setups.length)) ? '\n  ' : '')
            + setups.join('\n  ') + ((setupsEnd.length && setups.length) ? '\n  ' : '')
            + setupsEnd.join('\n  ') + '\n}' + '\n\n';
        return allDefs.replace(/\n\n+/g, '\n\n').replace(/\n*$/, '\n\n') + code;
    }

    scrubNakedValue(line) {
        return line + ';\n'
    }

    quote_(string) {
        // TODO: This is a quick hack.  Replace with goog.string.quote
        //return goog.string.quote(string);
        return "\"" + string + "\"";
    }

    scrub_(block, code) {
        if (code === null) {
            // Block has handled code generation itself.
            return '';
        }
        var commentCode = '';
        // Only collect comments for blocks that aren't inline.
        if (!block.outputConnection || !block.outputConnection.targetConnection) {
            // Collect comment for this block.
            let comment = block.getCommentText();
            if (comment) {
                commentCode += this.prefixLines(comment, '// ') + '\n';
            }
            // Collect comments for all value arguments.
            // Don't collect comments for nested statements.
            for (var x = 0; x < block.inputList.length; x++) {
                if (block.inputList[x].type == Blockly.INPUT_VALUE) {
                    var childBlock = block.inputList[x].connection.targetBlock();
                    if (childBlock) {
                        let comment = this.allNestedComments(childBlock);
                        if (comment) {
                            commentCode += this.prefixLines(comment, '// ');
                        }
                    }
                }
            }
        }
        var nextBlock = block.nextConnection && block.nextConnection.targetBlock();
        var nextCode = this.blockToCode(nextBlock);
        return commentCode + code + nextCode;
    }
}

const Arduino = new ArduinoGenerator();

const inout_digital_write2 = function (_, generator) {
    var dropdown_pin = generator.valueToCode(this, 'PIN', generator.ORDER_ATOMIC);
    var dropdown_stat = generator.valueToCode(this, 'STAT', generator.ORDER_ATOMIC);
    var code = "";
    var isVar = true;
    for (var pin of Profile.default.digital) {
        if (pin[1] === dropdown_pin) {
            isVar = false;
            break;
        }
    }
    if (isVar) {
        code = code + 'pinMode(' + dropdown_pin + ', OUTPUT);\n';
    } else {
        if (generator.setups_['setup_input_' + dropdown_pin]) {
            delete generator.setups_['setup_input_' + dropdown_pin];
        }
        generator.setups_['setup_output_' + dropdown_pin] = 'pinMode(' + dropdown_pin + ', OUTPUT);';
    }
    code += 'digitalWrite(' + dropdown_pin + ', ' + dropdown_stat + ');\n'
    return code;
}
const inout_analog_write = function (_, generator) {
    var dropdown_pin = generator.valueToCode(this, 'PIN', generator.ORDER_ATOMIC);
    //var dropdown_stat = this.getFieldValue('STAT');
    var value_num = generator.valueToCode(this, 'NUM', generator.ORDER_ATOMIC);
    const { pwm } = Profile.default;
    if (typeof pwm === 'object') {
        for (let i of pwm)
            if (dropdown_pin === i[1]) {
                generator.setups_['setup_output' + dropdown_pin] = 'pinMode(' + dropdown_pin + ', OUTPUT);';
                break;
            }
    }
    var code = 'analogWrite(' + dropdown_pin + ', ' + value_num + ');\n';
    return code;
}
const inout_analog_read = function (_, generator) {
    var dropdown_pin = generator.valueToCode(this, 'PIN', generator.ORDER_ATOMIC);
    const { analog } = Profile.default;
    if (typeof analog === 'object') {
        for (let i of analog)
            if (dropdown_pin === i[1]) {
                //generator.setups_['setup_output' + dropdown_pin] = 'pinMode(' + dropdown_pin + ', INPUT);';
                break;
            }
    }
    var code = 'analogRead(' + dropdown_pin + ')';
    return [code, generator.ORDER_ATOMIC];
}
const inout_digital_read = function (_, generator) {
    var dropdown_pin = this.getFieldValue('PIN');
    generator.setups_['setup_input_' + dropdown_pin] = 'pinMode(' + dropdown_pin + ', INPUT);';
    var code = 'digitalRead(' + dropdown_pin + ')';
    return [code, generator.ORDER_ATOMIC];
}
const controls_delay = function (_, generator) {
    var delay_time = generator.valueToCode(this, 'DELAY_TIME', generator.ORDER_ATOMIC) || '1000'
    var unit = this.getFieldValue('UNIT');
    var code = unit + '(' + delay_time + ');\n';
    return code;
};
const base_setup = function (_, generator) {
    var branch = generator.statementToCode(this, 'DO');
    branch = branch.replace(/(^\s*)|(\s*$)/g, "");//去除两端空格
    if (branch) {
        generator.setups_['setup_setup'] = branch;
    }
    return '';
};
const controls_if = function (_, generator) {
    // If/elseif/else condition.
    var n = 0;
    var argument = generator.valueToCode(this, 'IF' + n,
        generator.ORDER_NONE) || 'false';
    var branch = generator.statementToCode(this, 'DO' + n);
    var code = 'if (' + argument + ') {\n' + branch + '\n}';
    for (n = 1; n <= this.elseifCount_; n++) {
        argument = generator.valueToCode(this, 'IF' + n,
            generator.ORDER_NONE) || 'false';
        branch = generator.statementToCode(this, 'DO' + n);
        code += ' else if (' + argument + ') {\n' + branch + '}';
    }
    if (this.elseCount_) {
        branch = generator.statementToCode(this, 'ELSE');
        code += ' else {\n' + branch + '\n}';
    }
    return code + '\n';
};
const serial_print = function (_, generator) {
    var serial_select = this.getFieldValue('serial_select');
    var new_line = this.getFieldValue('new_line');
    var content = generator.valueToCode(this, 'CONTENT', generator.ORDER_ATOMIC) || '""'
    if (!generator.setups_['setup_serial_' + serial_select]) {
        generator.setups_['setup_serial_' + serial_select] = serial_select + '.begin(' + Profile.default.serial + ');';
    }
    var code = serial_select + '.' + new_line + '(' + content + ');\n';
    return code;
}
// Circuit Lab. Các hàm sinh mã AVR được nạp từ nguồn trong build.py.
const $ = id => document.getElementById(id);
const pairs = list => list.map(n=>[String(n),String(n)]);
const digital = pairs(Array.from({length:12},(_,i)=>13-i));
const analog = pairs(['A0','A1','A2','A3','A4','A5']);
const pwm = pairs([9,10,11,3,5,6]);
const Profile = {default:{digital,analog,pwm,serial:9600}};
const menu = (name,options)=>({type:'field_dropdown',name,options});
const num = (name,value,max=60000,min=0)=>({type:'field_number',name,value,min,max,precision:1});
const slot = name=>({type:'input_statement',name});
const defs = {
  program:['Khởi động %1 Lặp mãi %2','#116851',slot('INIT'),slot('LOOP')],
  led:['Chân %1 %2','#ad541b',menu('PIN',digital),menu('STAT',[['bật','HIGH'],['tắt','LOW']])],
  pwm:['PWM chân %1 mức %2','#ad541b',menu('PIN',pwm),num('NUM',128,255)],
  wait:['Chờ %1 ms','#7650a5',num('DELAY_TIME',500)],
  repeat:['Lặp %1 lần %2','#7650a5',num('N',3,1000,1),slot('DO')],
  light:['Nếu %1 < %2 %3 nếu không %4','#147675',menu('PIN',analog),num('LIMIT',512,1023),slot('DO0'),slot('ELSE')],
  button:['Nếu chân %1 ở mức cao %2 nếu không %3','#147675',menu('PIN',digital.slice().reverse()),slot('DO0'),slot('ELSE')],
  serial:['Gửi %1 qua Serial','#2364a1',menu('PIN',analog)],
  sound:['Còi chân %1 %2 Hz trong %3 ms','#2364a1',menu('PIN',pwm),num('HZ',440,10000,31),num('MS',250,10000,1)]
};
const types = Object.keys(defs);
Blockly.defineBlocksWithJsonArray(types.map(type=>{
  const [message0,colour,...args0]=defs[type];
  return {type,message0,colour,args0,...(type==='program'?{}:{previousStatement:null,nextStatement:null})};
}));
const ws=Blockly.inject('blocks',{
  media:'./blockly/media/',sounds:false,trashcan:true,maxBlocks:120,maxInstances:{program:1},
  toolbox:{kind:'flyoutToolbox',contents:types.slice(1).map(type=>({kind:'block',type}))},
  move:{scrollbars:true,drag:true,wheel:true},zoom:{controls:true,startScale:innerWidth<580?.55:.87,minScale:.35,maxScale:1.5},
  grid:{spacing:20,length:2,colour:'#b9d3c7',snap:true}
});
new ResizeObserver(()=>Blockly.svgResize(ws)).observe($('blocks'));
// Thu gọn đầu vào thành trường ngay trên khối cho học sinh mới học.
function emit(fn,b,values={},fields={},inputs={}) {
  const adapter=Object.create(Arduino);
  adapter.valueToCode=(_,name)=>String(values[name]??b.getFieldValue(name));
  adapter.statementToCode=(_,name)=>Arduino.statementToCode(b,inputs[name]??name);
  const view={getFieldValue:name=>fields[name]??b.getFieldValue(name),elseCount_:1,elseifCount_:0};
  return fn.call(view,b,adapter);
}
const sensor=b=>emit(inout_analog_read,b)[0];
Object.assign(Arduino.forBlock,{
  program(b){
    emit(base_setup,b,{},{},{DO:'INIT'});
    const body=Arduino.statementToCode(b,'LOOP').replace(/^  /gm,'').trimEnd();
    // Khởi tạo Serial và cấu hình chân trước các lệnh do học sinh ghép.
    if(Arduino.setups_.setup_setup){
      Arduino.setups_end_.init=Arduino.setups_.setup_setup;
      delete Arduino.setups_.setup_setup;
    }
    return body;
  },
  led:b=>emit(inout_digital_write2,b),
  pwm:b=>emit(inout_analog_write,b),
  wait:b=>emit(controls_delay,b,{},{UNIT:'delay'}),
  repeat:(b,g)=>'for (int i = 0; i < '+b.getFieldValue('N')+'; ++i) {\n'+g.statementToCode(b,'DO')+'}\n',
  light:b=>emit(controls_if,b,{IF0:sensor(b)+' < '+b.getFieldValue('LIMIT')}),
  button:b=>emit(controls_if,b,{IF0:emit(inout_digital_read,b)[0]+' == HIGH'}),
  serial:b=>emit(serial_print,b,{CONTENT:sensor(b)},{serial_select:'Serial',new_line:'println'}),
  sound:b=>'tone('+['PIN','HZ','MS'].map(name=>b.getFieldValue(name)).join(', ')+');\n'
});
const on=['led'],off=['led',{STAT:'LOW'}],wait=['wait'];
const lessons=[
  ['Thay cả hai khoảng chờ thành 250 ms. Trong một giây, LED tích hợp ở chân 13 nháy mấy lần?', [on,wait,off,wait]],
  ['Đo giá trị A0 khi che cảm biến ánh sáng. Đổi ngưỡng 512 để LED bật khi trời tối.', [['light',{},[on],[off]],['wait',{DELAY_TIME:100}]]],
  ['Nối chân giữa biến trở với A0. Mở Serial Monitor ở 9600 baud và xoay núm để xem giá trị.', [['serial'],wait]],
  ['Dùng nút nhấn với điện trở kéo xuống tại chân 2. Đảo hai khối bật và tắt để đổi cách LED phản hồi.', [['button',{},[on],[off]]]],
  ['Nối LED qua điện trở 330 Ω vào chân 9. So sánh độ sáng ở ba mức PWM.',[0,90,255].flatMap(NUM=>[['pwm',{NUM}],wait])],
  ['Kéo một khối vào phần khởi động để chạy một lần hoặc phần lặp mãi để chạy liên tục.',[]]
];
const key='circuitlab.uno.v1';
let active=0, last='',revision=0;
function chain(items){
  return items.reduceRight((next,[type,fields={},yes,no])=>{
    const block={type,fields};
    if(yes)block.inputs={DO0:{block:chain(yes)},ELSE:{block:chain(no)}};
    if(next)block.next={block:next};
    return block;
  },null);
}
function openLesson(index,saved){
  const items=lessons[index][1];
  active=index;
  $('demo').selectedIndex=index;
  $('hint').textContent=lessons[index][0];
  Blockly.serialization.workspaces.load(saved??{blocks:{languageVersion:0,blocks:[{
    type:'program',x:innerWidth<580?8:38,y:34,deletable:false,inputs:items.length?{LOOP:{block:chain(items)}}:{}
  }]}},ws);
  const root=ws.getTopBlocks().find(b=>b.type==='program');
  if(!root)throw Error('Thiếu khối chương trình');
  root.setDeletable(false);
  root.setEditable(true);
  ws.clearUndo();
  ws.scrollCenter();
  render();
}
function render(){
  const root=ws.getTopBlocks().find(b=>b.type==='program');
  if(!root)return;
  Arduino.init(ws);
  const code=Arduino.finish(Arduino.blockToCode(root)).trim()+'\n';
  if(last!==code){
    revision++;
    $('code').textContent=last=code;
    $('status').textContent='';
  }
  try{
    localStorage.setItem(key,JSON.stringify({active,state:Blockly.serialization.workspaces.save(ws)}));
    $('saved').textContent=ws.getTopBlocks().length>1?'Khối rời chưa được ghép':'Đã lưu trên máy';
  }catch{$('saved').textContent='Chưa lưu được bản nháp'}
}
try{
  const draft=JSON.parse(localStorage.getItem(key));
  openLesson(draft?.active??0,draft?.state);
}catch{openLesson(0)}
ws.addChangeListener(e=>{if(!e.isUiEvent)render()});
$('reset').onclick=()=>{
  if(confirm('Nạp bài mẫu sẽ thay thế bản nháp hiện tại. Tiếp tục?'))openLesson($('demo').selectedIndex);
};
$('undo').onclick=()=>ws.undo(false);
$('redo').onclick=()=>ws.undo(true);
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(last);$('status').textContent='Đã sao chép mã'}
  catch{$('status').textContent='Hãy chọn mã và sao chép thủ công.'}
};
$('download').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([last],{type:'text/plain'}));
  a.download='STEMLab-Uno.ino';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('compile').onclick=async()=>{
  const id=revision;
  $('compile').disabled=true;
  $('status').textContent='Đang biên dịch…';
  try{
    const res=await fetch('/api/compile/',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({code:last,board_fqbn:'arduino:avr:uno'}),signal:AbortSignal.timeout(60000)});
    const result=await res.json();
    if(id===revision)$('status').textContent=result.success?'Biên dịch thành công':result.error||'Không thể biên dịch';
  }catch{if(id===revision)$('status').textContent='Không kết nối được trình biên dịch cục bộ. Bạn vẫn có thể tải .ino.'}
  finally{$('compile').disabled=false}
};

})();